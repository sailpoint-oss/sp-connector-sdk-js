/* Copyright (c) 2026. SailPoint Technologies, Inc. All rights reserved. */

import { AuditLogResourceInput, ResourceInput, ResourceOutput } from './command'

/**
 * Input object of `std:resource:delta` command
 *
 * A delta run reads what changed since the state it saved last (`res.saveState`), which comes back as `state`. On a
 * dataset's first run there is no state and `lookbackDays` says how far back to read instead.
 */
export type StdResourceDeltaInput = ResourceInput &
	AuditLogResourceInput & {
		state?: Record<string, any>
		lookbackDays?: number
	}

/**
 * Output object of `std:resource:delta` command
 */
export type StdResourceDeltaOutput = ResourceOutput
