/* Copyright (c) 2021. SailPoint Technologies, Inc. All rights reserved. */

import { AccountSchema, Attributes, CommandState, ObjectOutput, Permission } from './command'

/**
 * Input object of `std:account:list` command
 */
export type StdAccountListInput = {
	stateful?: boolean
	state?: CommandState
	schema?: AccountSchema
	/**
	 * Value from the last `res.checkpoint()` of an interrupted attempt. Present only when a
	 * resumable run is resumed. It is opaque: check its shape, and start fresh if it doesn't parse.
	 */
	__checkpoint?: unknown
}

/**
 * Output object of `std:account:list` command
 */
export type StdAccountListOutput = ObjectOutput & {
	disabled?: boolean
	locked?: boolean
	deleted?: boolean
	incomplete?: boolean
	finalUpdate?: boolean
	attributes: Attributes
	permissions?: Permission[]
}
