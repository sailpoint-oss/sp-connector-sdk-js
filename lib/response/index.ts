/* Copyright (c) 2021. SailPoint Technologies, Inc. All rights reserved. */

import { Writable } from 'stream'

/**
 * Response interface
 */
export interface Response<T> {
	send(output: T): void
	saveState(state: any): void
	keepAlive(): void
	patchConfig(patches: Patch[]): void
	/**
	 * Optional so that existing implementations of this interface, such as test mocks,
	 * keep compiling. The SDK's own implementations always provide it.
	 */
	checkpoint?(value: any): void
}

/**
 * Response implementation for sending command output in chunks
 */
export class ResponseStream<T> implements Response<T> {
	protected readonly _writable: Writable

	constructor(writable: Writable) {
		this._writable = writable
	}

	/**
	 * Send command output
	 * @param chunk output chunk
	 */
	send(chunk: T): void {
		this._writable.write(new RawResponse(chunk))
	}

	/**
	 * Save state for stateful command
	 * @param state the end state of running the stateful command
	 */
	saveState(state: any): void {
		this._writable.write(new RawResponse(state, ResponseType.State))
	}

	/**
	 * Indicates that the commands is still running.
	 *
	 * Can be used to avoid a timeout error in the case when a command
	 * is unable to return responses in a timely manner but is still
	 * actively processing the command.
	 */
	keepAlive(): void {
		this._writable.write(new RawResponse({}, ResponseType.KeepAlive))
	}

	patchConfig(patches: Patch[]): void {
		this._writable.write(new RawResponse(patches, ResponseType.Config))
	}

	/**
	 * Save a resume point for a resumable `std:account:list` run.
	 *
	 * The value is opaque to the SDK and the platform. If the run is interrupted, a new
	 * attempt receives it back as `input.__checkpoint`. The checkpoint is written on the
	 * same stream as `send()`, so every record sent before this call stays ahead of it.
	 *
	 * Every call is forwarded. The SDK does not throttle or store checkpoints.
	 *
	 * The value is copied when this is called, so changing the object afterwards does not
	 * change the checkpoint. It must be JSON-serialisable: a circular reference or BigInt
	 * throws here. `undefined` is ignored and sends nothing.
	 *
	 * @param value resume point covering only records already passed to `send()`
	 */
	checkpoint(value: any): void {
		if (value === undefined) {
			return
		}
		const snapshot = JSON.parse(JSON.stringify(value))
		this._writable.write(new RawResponse({ value: snapshot }, ResponseType.Checkpoint))
	}
}

/**
 * Enum representing different types of responses
 */
export enum ResponseType {
	Output = 'output',
	State = 'state',
	KeepAlive = 'keepAlive',
	Config = 'config',
	Checkpoint = 'checkpoint'
}

/**
 * RawResponse is the response that sdk sends out as command output
 */
export class RawResponse {
    type: ResponseType
	data: string

    constructor(data: any, type = ResponseType.Output) {
       this.data = data
		this.type = type
	}
}

/**
 * Enum PatchOp is the config patch operations
 */
export enum PatchOp {
	Add = 'add',
	Replace = 'replace',
	Remove = 'remove'
}

/**
 * Patch is a JSON patch for source config
 */
export type Patch = { op: PatchOp, path: string, value?: any }

/**
 * Response implementation which transforms output from I to O.
 */
export class ResponseStreamTransform<I, O> implements Response<I> {
	protected readonly _inner: Response<O>
	protected readonly _transform: (v: I) => O

	constructor(inner: Response<O>, transform: (v: I) => O) {
		this._inner = inner;
		this._transform = transform;
	}

	/**
	 * Send command output
	 * @param chunk output chunk
	 */
	send(chunk: I): void {
		this._inner.send(this._transform(chunk));
	}

	/**
	 * Save state for stateful command
	 * @param state the end state of running the stateful command
	 */
	saveState(state: any): void {
		this._inner.saveState(state);
	}

	/**
	 * Indicates that the commands is still running.
	 *
	 * Can be used to avoid a timeout error in the case when a command
	 * is unable to return responses in a timely manner but is still
	 * actively processing the command.
	 */
	keepAlive(): void {
		this._inner.keepAlive();
	}

	patchConfig(patches: Patch[]): void {
		this._inner.patchConfig(patches);
	}

	/**
	 * Save a resume point. The value is passed through without being transformed.
	 * Does nothing if the inner response does not implement `checkpoint`.
	 * @param value resume point covering only records already passed to `send()`
	 */
	checkpoint(value: any): void {
		this._inner.checkpoint?.(value);
	}
}
