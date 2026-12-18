/* Copyright (c) 2026. SailPoint Technologies, Inc. All rights reserved. */

import { AuditLogResourceInput, ResourceInput, ResourceOutput, Schema } from './command'

/**
 * Input object of `std:resource:list` command
 *
 * On an audit log dataset a list is a full read: the platform never sends saved state, and `lookbackDays` says how far
 * back to read. The handler saves its new state with `res.saveState`, which a later `std:resource:delta` gets back as
 * `state`.
 */
export type StdResourceListInput = ResourceInput &
	AuditLogResourceInput & {
		schemas?: Schema[]
		lookbackDays?: number
	}

/**
 * Output object of `std:resource:list` command
 */
export type StdResourceListOutput = ResourceOutput
