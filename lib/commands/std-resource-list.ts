/* Copyright (c) 2026. SailPoint Technologies, Inc. All rights reserved. */

import { AuditLogResourceInput, ResourceInput, ResourceOutput, Schema } from './command'

/**
 * Input object of `std:resource:list` command
 *
 * On an audit log dataset a list reads like a delta: from the state it saved last (`res.saveState`), which comes back
 * as `state`, or `lookbackDays` back when there is none, as when the platform re-reads the whole window.
 */
export type StdResourceListInput = ResourceInput &
	AuditLogResourceInput & {
		schemas?: Schema[]
		state?: Record<string, any>
		lookbackDays?: number
	}

/**
 * Output object of `std:resource:list` command
 */
export type StdResourceListOutput = ResourceOutput
