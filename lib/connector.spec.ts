/* Copyright (c) 2021. SailPoint Technologies, Inc. All rights reserved. */

import { Connector, createConnector } from './connector'
import { readConfig } from './config'
import { DatasetSchema, Schema, StandardCommand } from './commands'
import { PassThrough } from 'stream'
import { ResponseStream, ResponseStreamTransform, ScanResponse } from './response'
import { major } from 'semver'

import packageJson from '../package.json'
import { createConnectorCustomizer, CustomizerType } from './connector-customizer'
import {
	Context,
	AssumeAwsRoleRequest,
	AssumeAwsRoleResponse,
	OAuth2AccessTokenRequest,
	OAuth2AccessTokenResponse,
} from './connector-handler'
import path from 'path'
import { logger } from './logger'

const mockFS = require('mock-fs');

class MockContext implements Context {
	config = {}
	id = 'mockId'
	mockKey = 'mockValue'

	reloadConfig(): Promise<any> {
		return Promise.resolve({})
	}

	assumeAwsRole(assumeAwsRoleRequest: AssumeAwsRoleRequest): Promise<AssumeAwsRoleResponse> {
		return Promise.resolve(new AssumeAwsRoleResponse('ccessKeyId', 'secretAccessKey', 'sessionToken', '123'))
	}

	getOAuth2AccessToken(request: OAuth2AccessTokenRequest): Promise<OAuth2AccessTokenResponse> {
		return Promise.resolve({
			accessToken: 'mockAccessToken',
			expiry: '2025-12-31T23:59:59Z',
			tokenType: 'Bearer',
			refreshToken: 'mockRefreshToken',
		})
	}
}

const MOCK_CONTEXT = new MockContext()

describe('OAuth2AccessTokenRequest and OAuth2AccessTokenResponse', () => {
	it('OAuth2AccessTokenRequest accepts a flat credential-shaped body', () => {
		const request: OAuth2AccessTokenRequest = {
			provider: 'salesforce',
			refreshToken: 'refresh-token-xyz',
			clientConfig: { okta_domain: 'acme', tenant_id: 'tenant-1' },
		}
		const generic: OAuth2AccessTokenRequest = { ...request }
		expect(generic.provider).toBe('salesforce')
		expect(generic.refreshToken).toBe('refresh-token-xyz')
		expect(generic.clientConfig).toEqual({ okta_domain: 'acme', tenant_id: 'tenant-1' })
	})

	it('OAuth2AccessTokenRequest allows extra top-level keys alongside credentials', () => {
		const request: OAuth2AccessTokenRequest = {
			provider: 'google',
			refreshToken: 'refresh-abc',
			meta: { traceId: 't1' },
		}
		expect(request.meta).toEqual({ traceId: 't1' })
	})

	it('OAuth2AccessTokenResponse is a generic record', () => {
		const response: OAuth2AccessTokenResponse = {
			accessToken: 'access-token-123',
			expiry: '2025-12-31T23:59:59Z',
			tokenType: 'Bearer',
			refreshToken: 'new-refresh-token',
			customAttributes: {
				instance_url: 'https://acme.salesforce.com',
				id_token: 'jwt-xyz',
			},
		}
		expect(response.accessToken).toBe('access-token-123')
		expect(response.customAttributes).toEqual({
			instance_url: 'https://acme.salesforce.com',
			id_token: 'jwt-xyz',
		})
	})
})

describe('class properties and methods', () => {
	it('sdkVersion in Connector class should match major version in package.json', () => {
		const connector = createConnector()
		expect(connector.sdkVersion).toStrictEqual(major(packageJson.version))
		expect(connector.sdkVersion).toStrictEqual(Connector.SDK_VERSION)
	})

	it('should add handlers to connector', () => {
		const connector = createConnector()
			.stdAccountCreate(async (context, input, res) => {})
			.stdAccountDelete(async (context, input, res) => {})
			.stdAccountDisable(async (context, input, res) => {})
			.stdAccountDiscoverSchema(async (context, input, res) => {})
			.stdAccountEnable(async (context, input, res) => {})
			.stdAccountList(async (context, input, res) => {})
			.stdAccountRead(async (context, input, res) => {})
			.stdAccountUnlock(async (context, input, res) => {})
			.stdAccountUpdate(async (context, input, res) => {})
			.stdAuthenticate(async (context, input, res) => {})
			.stdConfigOptions(async (context, input, res) => {})
			.stdApplicationDiscoveryList(async (context, input, res) => {})
			.stdEntitlementList(async (context, input, res) => {})
			.stdEntitlementRead(async (context, input, res) => {})
			.stdTestConnection(async (context, input, res) => {})
			.stdSsfStreamCreate(async (context, input, res) => {})
			.stdSsfStreamDelete(async (context, input, res) => {})
			.stdSsfStreamDiscover(async (context, input, res) => {})
			.stdSsfStreamReadJwks(async (context, input, res) => {})
			.stdSsfStreamRead(async (context, input, res) => {})
			.stdSsfStreamReplace(async (context, input, res) => {})
			.stdSsfStreamStatusUpdate(async (context, input, res) => {})
			.stdSsfStreamVerify(async (context, input, res) => {})
			.stdSsfStreamUpdate(async (context, input, res) => {})
			.stdAgentList(async (context, input, res) => {})
			.stdMachineIdentityList(async (context, input, res) => {})
			.stdResourceList(async (context, input, res) => {})
			.stdResourceDelete(async (context, input, res) => {})
			.stdResourceDisable(async (context, input, res) => {})
			.stdResourceEnable(async (context, input, res) => {})
			.command('mock:custom:command', async (context, input, res) => {})

		expect(connector.handlers.size).toBe(32)
	})
})

describe('exec handlers', () => {
	it('should execute stdAccountCreateHandler', async () => {
		const connector = createConnector().stdAccountCreate(async (context, input, res) => {
			expect(context).toBeDefined()
			expect(input.identity).toStrictEqual('mockIdentity')
			expect(input.attributes).toStrictEqual({})
			expect(res).toBeInstanceOf(ResponseStream)
		})

		await connector._exec(
			StandardCommand.StdAccountCreate,
			MOCK_CONTEXT,
			{
				identity: 'mockIdentity',
				attributes: {},
			},
			new PassThrough({ objectMode: true })
		)
	})

	it('should execute stdAccountDeleteHandler', async () => {
		const connector = createConnector().stdAccountDelete(async (context, input, res) => {
			expect(context).toBeDefined()
			expect(input.identity).toStrictEqual('mockIdentity')
			expect(res).toBeInstanceOf(ResponseStream)
		})

		await connector._exec(
			StandardCommand.StdAccountDelete,
			MOCK_CONTEXT,
			{
				identity: 'mockIdentity',
			},
			new PassThrough({ objectMode: true })
		)
	})

	it('should execute stdAccountDiscoverSchemaHandler', async () => {
		const connector = createConnector().stdAccountDiscoverSchema(async (context, input, res) => {
			expect(context).toBeDefined()
			expect(input).toBeUndefined()
			expect(res).toBeInstanceOf(ResponseStream)
		})

		await connector._exec(
			StandardCommand.StdAccountDiscoverSchema,
			MOCK_CONTEXT,
			undefined,
			new PassThrough({ objectMode: true })
		)
	})

	it('should execute stdAccountListHandler', async () => {
		const connector = createConnector().stdAccountList(async (context, input, res) => {
			expect(context).toBeDefined()
			expect(input).toBeUndefined()
			expect(res).toBeInstanceOf(ResponseStream)
		})

		await connector._exec(
			StandardCommand.StdAccountList,
			MOCK_CONTEXT,
			undefined,
			new PassThrough({ objectMode: true })
		)
	})

	it('should execute stdAccountReadHandler', async () => {
		const connector = createConnector().stdAccountRead(async (context, input, res) => {
			expect(context).toBeDefined()
			expect(input.identity).toStrictEqual('mockIdentity')
			expect(res).toBeInstanceOf(ResponseStream)
		})

		await connector._exec(
			StandardCommand.StdAccountRead,
			MOCK_CONTEXT,
			{ identity: 'mockIdentity' },
			new PassThrough({ objectMode: true })
		)
	})

	it('should execute stdAccountUpdateHandler', async () => {
		const connector = createConnector().stdAccountUpdate(async (context, input, res) => {
			expect(context).toBeDefined()
			expect(input.identity).toStrictEqual('mockIdentity')
			expect(input.changes).toStrictEqual([])
			expect(res).toBeInstanceOf(ResponseStream)
		})

		await connector._exec(
			StandardCommand.StdAccountUpdate,
			MOCK_CONTEXT,
			{ identity: 'mockIdentity', changes: [] },
			new PassThrough({ objectMode: true })
		)
	})

	it('should execute stdAuthenticateHandler', async () => {
		const connector = createConnector().stdAuthenticate(async (context, input, res) => {
			expect(context).toBeDefined()
			expect(input.identity).toStrictEqual('mockIdentity')
			expect(input.username).toStrictEqual('mockUsername')
			expect(input.password).toStrictEqual('mockPassword')
			expect(input.options).toStrictEqual({})
			expect(res).toBeInstanceOf(ResponseStream)
		})

		await connector._exec(
			StandardCommand.StdAuthenticate,
			MOCK_CONTEXT,
			{ identity: 'mockIdentity', username: 'mockUsername', password: 'mockPassword', options :{}},
			new PassThrough({ objectMode: true })
		)
	})

	it('should execute handler that calls context.getOAuth2AccessToken', async () => {
		const connector = createConnector().stdTestConnection(async (context, input, res) => {
			expect(context).toBeDefined()
			const request: OAuth2AccessTokenRequest = {
				provider: 'salesforce',
				refreshToken: 'refresh-token',
			}
			const tokenResponse = await context.getOAuth2AccessToken(request)
			expect(tokenResponse.accessToken).toBe('mockAccessToken')
			expect(tokenResponse.expiry).toBe('2025-12-31T23:59:59Z')
			expect(tokenResponse.tokenType).toBe('Bearer')
			expect(tokenResponse.refreshToken).toBe('mockRefreshToken')
			res.send({})
		})

		await connector._exec(
			StandardCommand.StdTestConnection,
			MOCK_CONTEXT,
			undefined,
			new PassThrough({ objectMode: true })
		)
	})

	it('should execute stdConfigOptionsHandler', async () => {
		const connector = createConnector().stdConfigOptions(async (context, input, res) => {
			expect(context).toBeDefined()
			expect(input.key).toStrictEqual('mockKey')
			expect(res).toBeInstanceOf(ResponseStream)
		})

		await connector._exec(
			StandardCommand.StdConfigOptions,
			MOCK_CONTEXT,
			{ key: 'mockKey'},
			new PassThrough({ objectMode: true })
		)
	})

	it('should execute stdApplicationDiscoveryListHandler', async () => {
		const connector = createConnector().stdApplicationDiscoveryList(async (context, input, res) => {
			expect(context).toBeDefined()
			expect(input).toBeUndefined()
			expect(res).toBeInstanceOf(ResponseStream)
		})

		await connector._exec(
			StandardCommand.StdApplicationDiscoveryList,
			MOCK_CONTEXT,
			undefined,
			new PassThrough({ objectMode: true })
		)
	})

	it('should execute stdApplicationDiscoveryListWithDataset', async () => {
		let datasetIds: string[] = [];
		const connector = createConnector().stdApplicationDiscoveryListWithDataset(async (context, input, res) => {
			expect(context).toBeDefined()
			expect(input).toBeDefined()
			expect(res).toBeInstanceOf(ResponseStreamTransform)
			datasetIds.push(input.datasetId)
		})

		await connector._exec(
			StandardCommand.StdApplicationDiscoveryList,
			MOCK_CONTEXT,
			{ datasetIds: ["dataset1", "dataset2"] },
			new PassThrough({ objectMode: true })
		)

		expect(datasetIds).toEqual(["dataset1", "dataset2"])
	})

	describe('stdApplicationDiscoveryListWithDataset - additionalParameters enhancements', () => {
		it('should pass additionalParameters in fallback mode (single datasetId)', async () => {
			let receivedInput: any = null;
			const connector = createConnector().stdApplicationDiscoveryListWithDataset(async (context, input, res) => {
				receivedInput = input;
			})

			const additionalParams = {
				savvy_url: 'https://test.s3.url/presigned',
				other_param: 'test_value'
			};

			await connector._exec(
				StandardCommand.StdApplicationDiscoveryList,
				MOCK_CONTEXT,
				{ datasetId: 'savvy:applications', additionalParameters: additionalParams },
				new PassThrough({ objectMode: true })
			)

			expect(receivedInput).toBeDefined();
			expect(receivedInput.datasetId).toBe('savvy:applications');
			expect(receivedInput.additionalParameters).toBeDefined();
			expect(receivedInput.additionalParameters.savvy_url).toBe('https://test.s3.url/presigned');
			expect(receivedInput.additionalParameters.other_param).toBe('test_value');
		})

		it('should handle fallback mode without additionalParameters (backward compatibility)', async () => {
			let receivedInput: any = null;
			const connector = createConnector().stdApplicationDiscoveryListWithDataset(async (context, input, res) => {
				receivedInput = input;
			})

			await connector._exec(
				StandardCommand.StdApplicationDiscoveryList,
				MOCK_CONTEXT,
				{ datasetId: 'savvy:applications' },
				new PassThrough({ objectMode: true })
			)

			expect(receivedInput).toBeDefined();
			expect(receivedInput.datasetId).toBe('savvy:applications');
			expect(receivedInput.additionalParameters).toBeUndefined();
		})

		it('should pass additionalParameters in dataset-aware mode (array of datasetIds)', async () => {
			const receivedInputs: any[] = [];
			const connector = createConnector().stdApplicationDiscoveryListWithDataset(async (context, input, res) => {
				receivedInputs.push(input);
			})

			const additionalParams = {
				savvy_url: 'https://test.s3.url/presigned',
				other_param: 'test_value'
			};

			await connector._exec(
				StandardCommand.StdApplicationDiscoveryList,
				MOCK_CONTEXT,
				{ datasetIds: ['savvy:applications', 'savvy:other'], additionalParameters: additionalParams },
				new PassThrough({ objectMode: true })
			)

			expect(receivedInputs.length).toBe(2);
			expect(receivedInputs[0].datasetId).toBe('savvy:applications');
			expect(receivedInputs[0].additionalParameters).toBeDefined();
			expect(receivedInputs[0].additionalParameters.savvy_url).toBe('https://test.s3.url/presigned');
			expect(receivedInputs[0].additionalParameters.other_param).toBe('test_value');
			expect(receivedInputs[1].datasetId).toBe('savvy:other');
			expect(receivedInputs[1].additionalParameters).toBeDefined();
			expect(receivedInputs[1].additionalParameters.savvy_url).toBe('https://test.s3.url/presigned');
			expect(receivedInputs[1].additionalParameters.other_param).toBe('test_value');
		})

		it('should handle dataset-aware mode without additionalParameters (backward compatibility)', async () => {
			const receivedInputs: any[] = [];
			const connector = createConnector().stdApplicationDiscoveryListWithDataset(async (context, input, res) => {
				receivedInputs.push(input);
			})

			await connector._exec(
				StandardCommand.StdApplicationDiscoveryList,
				MOCK_CONTEXT,
				{ datasetIds: ['savvy:applications', 'savvy:other'] },
				new PassThrough({ objectMode: true })
			)

			expect(receivedInputs.length).toBe(2);
			expect(receivedInputs[0].datasetId).toBe('savvy:applications');
			expect(receivedInputs[0].additionalParameters).toBeUndefined();
			expect(receivedInputs[1].datasetId).toBe('savvy:other');
			expect(receivedInputs[1].additionalParameters).toBeUndefined();
		})

		it('should handle empty datasetIds array (fallback to single datasetId mode)', async () => {
			let receivedInput: any = null;
			const connector = createConnector().stdApplicationDiscoveryListWithDataset(async (context, input, res) => {
				receivedInput = input;
			})

			const additionalParams = {
				savvy_url: 'https://test.s3.url/presigned'
			};

			await connector._exec(
				StandardCommand.StdApplicationDiscoveryList,
				MOCK_CONTEXT,
				{ datasetIds: [], datasetId: 'savvy:applications', additionalParameters: additionalParams },
				new PassThrough({ objectMode: true })
			)

			expect(receivedInput).toBeDefined();
			expect(receivedInput.datasetId).toBe('savvy:applications');
			expect(receivedInput.additionalParameters).toBeDefined();
			expect(receivedInput.additionalParameters.savvy_url).toBe('https://test.s3.url/presigned');
		})

		it('should handle null input (fallback mode with empty datasetId)', async () => {
			let receivedInput: any = null;
			const connector = createConnector().stdApplicationDiscoveryListWithDataset(async (context, input, res) => {
				receivedInput = input;
			})

			await connector._exec(
				StandardCommand.StdApplicationDiscoveryList,
				MOCK_CONTEXT,
				null,
				new PassThrough({ objectMode: true })
			)

			expect(receivedInput).toBeDefined();
			expect(receivedInput.datasetId).toBe('');
			expect(receivedInput.additionalParameters).toBeUndefined();
		})

		it('should handle undefined input (fallback mode with empty datasetId)', async () => {
			let receivedInput: any = null;
			const connector = createConnector().stdApplicationDiscoveryListWithDataset(async (context, input, res) => {
				receivedInput = input;
			})

			await connector._exec(
				StandardCommand.StdApplicationDiscoveryList,
				MOCK_CONTEXT,
				undefined,
				new PassThrough({ objectMode: true })
			)

			expect(receivedInput).toBeDefined();
			expect(receivedInput.datasetId).toBe('');
			expect(receivedInput.additionalParameters).toBeUndefined();
		})

		it('should handle multiple datasets with complex additionalParameters', async () => {
			const receivedInputs: any[] = [];
			const connector = createConnector().stdApplicationDiscoveryListWithDataset(async (context, input, res) => {
				receivedInputs.push(input);
			})

			const additionalParams = {
				savvy_url: 'https://test.s3.url/presigned',
				param1: 'value1',
				param2: 123,
				nested: {
					key: 'nested_value'
				},
				array: [1, 2, 3]
			};

			await connector._exec(
				StandardCommand.StdApplicationDiscoveryList,
				MOCK_CONTEXT,
				{ datasetIds: ['dataset1', 'dataset2', 'dataset3'], additionalParameters: additionalParams },
				new PassThrough({ objectMode: true })
			)

			expect(receivedInputs.length).toBe(3);
			receivedInputs.forEach((input, index) => {
				expect(input.datasetId).toBe(`dataset${index + 1}`);
				expect(input.additionalParameters).toBeDefined();
				expect(input.additionalParameters.savvy_url).toBe('https://test.s3.url/presigned');
				expect(input.additionalParameters.param1).toBe('value1');
				expect(input.additionalParameters.param2).toBe(123);
				expect(input.additionalParameters.nested).toEqual({ key: 'nested_value' });
				expect(input.additionalParameters.array).toEqual([1, 2, 3]);
			});
		})
	})

	describe('duplicate datasetIds deduplication', () => {
		it('should invoke stdApplicationDiscoveryListWithDataset once per unique datasetId', async () => {
			const datasetIds: string[] = []
			const connector = createConnector().stdApplicationDiscoveryListWithDataset(async (_context, input) => {
				datasetIds.push(input.datasetId)
			})

			await connector._exec(
				StandardCommand.StdApplicationDiscoveryList,
				MOCK_CONTEXT,
				{ datasetIds: ['serviceNow:agent', 'serviceNow:agent', 'other:dataset'] },
				new PassThrough({ objectMode: true })
			)

			expect(datasetIds).toEqual(['serviceNow:agent', 'other:dataset'])
		})

		it('should invoke stdAgentList once per unique datasetId', async () => {
			const datasetIds: string[] = []
			const connector = createConnector().stdAgentList(async (_context, input) => {
				datasetIds.push(input.datasetId)
			})

			await connector._exec(
				'std:agent:list',
				MOCK_CONTEXT,
				{ datasetIds: ['dataset1', 'dataset1', 'dataset2'] },
				new PassThrough({ objectMode: true })
			)

			expect(datasetIds).toEqual(['dataset1', 'dataset2'])
		})

		it('should invoke stdMachineIdentityList once per unique datasetId', async () => {
			const datasetIds: string[] = []
			const connector = createConnector().stdMachineIdentityList(async (_context, input) => {
				datasetIds.push(input.datasetId)
			})

			await connector._exec(
				'std:machine-identity:list',
				MOCK_CONTEXT,
				{ datasetIds: ['serviceNow:agent', 'serviceNow:agent'] },
				new PassThrough({ objectMode: true })
			)

			expect(datasetIds).toEqual(['serviceNow:agent'])
		})

		it('should pass additionalParameters once per unique datasetId in application discovery', async () => {
			const receivedInputs: any[] = []
			const connector = createConnector().stdApplicationDiscoveryListWithDataset(async (_context, input) => {
				receivedInputs.push(input)
			})

			const additionalParams = {
				savvy_url: 'https://test.s3.url/presigned',
				other_param: 'test_value',
			}

			await connector._exec(
				StandardCommand.StdApplicationDiscoveryList,
				MOCK_CONTEXT,
				{
					datasetIds: ['savvy:applications', 'savvy:applications', 'savvy:other'],
					additionalParameters: additionalParams,
				},
				new PassThrough({ objectMode: true })
			)

			expect(receivedInputs).toHaveLength(2)
			expect(receivedInputs.map((input) => input.datasetId)).toEqual(['savvy:applications', 'savvy:other'])
			receivedInputs.forEach((input) => {
				expect(input.additionalParameters).toEqual(additionalParams)
			})
		})

		it('should pass datasetSchemas once per unique datasetId in stdAgentList', async () => {
			const datasetIds: string[] = []
			const receivedSchemas: (DatasetSchema | undefined)[] = []
			const mockSchemas: Record<string, DatasetSchema> = {
				dataset1: {
					name: 'Dataset 1',
					config: { datasetId: 'datasetId1', datasetType: 'std:agent' },
					displayAttribute: 'name',
					identityAttribute: 'id',
					groupAttribute: 'group',
					attributes: [{ name: 'foo', description: '', type: 'string' }],
				},
				dataset2: {
					name: 'Dataset 2',
					config: { datasetId: 'datasetId2', datasetType: 'std:agent' },
					displayAttribute: 'displayName',
					identityAttribute: 'identifier',
					groupAttribute: 'group',
					attributes: [{ name: 'firstname', description: '', type: 'string' }],
				},
			}

			const connector = createConnector().stdAgentList(async (_context, input) => {
				datasetIds.push(input.datasetId)
				receivedSchemas.push(input.datasetSchema)
			})

			await connector._exec(
				'std:agent:list',
				MOCK_CONTEXT,
				{
					datasetIds: ['dataset1', 'dataset1', 'dataset2'],
					datasetSchemas: mockSchemas,
				},
				new PassThrough({ objectMode: true })
			)

			expect(datasetIds).toEqual(['dataset1', 'dataset2'])
			expect(receivedSchemas).toEqual([mockSchemas.dataset1, mockSchemas.dataset2])
		})

		it('should pass datasetSchemas once per unique datasetId in stdMachineIdentityList', async () => {
			const datasetIds: string[] = []
			const receivedSchemas: (DatasetSchema | undefined)[] = []
			const mockSchemas: Record<string, DatasetSchema> = {
				dataset1: {
					name: 'Dataset 1',
					config: { datasetId: 'datasetId1', datasetType: 'std:machine-identity' },
					displayAttribute: 'name',
					identityAttribute: 'id',
					groupAttribute: 'group',
					attributes: [{ name: 'foo', description: '', type: 'string' }],
				},
				dataset2: {
					name: 'Dataset 2',
					config: { datasetId: 'datasetId2', datasetType: 'std:machine-identity' },
					displayAttribute: 'displayName',
					identityAttribute: 'identifier',
					groupAttribute: 'group',
					attributes: [{ name: 'firstname', description: '', type: 'string' }],
				},
			}

			const connector = createConnector().stdMachineIdentityList(async (_context, input) => {
				datasetIds.push(input.datasetId)
				receivedSchemas.push(input.datasetSchema)
			})

			await connector._exec(
				'std:machine-identity:list',
				MOCK_CONTEXT,
				{
					datasetIds: ['dataset1', 'dataset2', 'dataset1'],
					datasetSchemas: mockSchemas,
				},
				new PassThrough({ objectMode: true })
			)

			expect(datasetIds).toEqual(['dataset1', 'dataset2'])
			expect(receivedSchemas).toEqual([mockSchemas.dataset1, mockSchemas.dataset2])
		})
	})

	it('should execute stdEntitlementListHandler', async () => {
		const connector = createConnector().stdEntitlementList(async (context, input, res) => {
			expect(context).toBeDefined()
			expect(input).toBeUndefined()
			expect(res).toBeInstanceOf(ResponseStream)
		})

		await connector._exec(
			StandardCommand.StdEntitlementList,
			MOCK_CONTEXT,
			undefined,
			new PassThrough({ objectMode: true })
		)
	})

	it('should execute stdEntitlementRead', async () => {
		const connector = createConnector().stdEntitlementRead(async (context, input, res) => {
			expect(context).toBeDefined()
			expect(input.identity).toStrictEqual('mockIdentity')
			expect(res).toBeInstanceOf(ResponseStream)
		})

		await connector._exec(
			StandardCommand.StdEntitlementRead,
			MOCK_CONTEXT,
			{ identity: 'mockIdentity' },
			new PassThrough({ objectMode: true })
		)
	})

	it('should execute stdTestConnectionHandler', async () => {
		const connector = createConnector().stdTestConnection(async (context, input, res) => {
			expect(context).toBeDefined()
			expect(input).toBeUndefined()
			expect(res).toBeInstanceOf(ResponseStream)

			res.send({})
		})

		await connector._exec(
			StandardCommand.StdTestConnection,
			MOCK_CONTEXT,
			undefined,
			new PassThrough({ objectMode: true }).on('data', (chunk) => expect(chunk).toEqual({
				"type": "output",
				"data": {},
			}))
		)
	})

	it('should execute std:spec:read handler', async () => {
		const spec = {
			name: "empty connector",
			visibility: "public",
			topology: "private",
			commands: [],
			sourceConfig: [],
		}
		const res = new PassThrough({objectMode: true})
		const connector = createConnector()

		mockFS({
			'connector-spec.json': JSON.stringify(spec),
			[path.join(__dirname, 'connector-spec.json')]: JSON.stringify(spec),
		})
		await connector._exec('std:spec:read', MOCK_CONTEXT, undefined, res)
		mockFS.restore()

		const out = res.read(1)
		expect(out).toEqual({
			"type": "output",
			"data": {"specification": spec},
		})
	})

	it('should execute stdAgentListHandler', async () => {
		let datasetIds: string[] = [];
		const connector = createConnector().stdAgentList(async (context, input, res) => {
			expect(context).toBeDefined()
			expect(input).toBeDefined()
			expect(res).toBeInstanceOf(ResponseStreamTransform)
			datasetIds.push(input.datasetId)
		})

		await connector._exec(
			"std:agent:list",
			MOCK_CONTEXT,
			{ datasetIds: ["dataset1", "dataset2"] },
			new PassThrough({ objectMode: true })
		)

		expect(datasetIds).toEqual(["dataset1", "dataset2"])
	})

	it('should execute stdAgentListHandler with datasetSchemas', async () => {
		const datasetIds: string[] = [];
		const receivedSchemas: (DatasetSchema | undefined)[] = [];

		// Mock dataset schemas for test
		const mockSchemas: Record<string, DatasetSchema> = {
			dataset1: {
				name: 'Dataset 1',
				config: {
					datasetId: 'datasetId1',
					datasetType: 'std:agent'
				},
				displayAttribute: 'name',
				identityAttribute: 'id',
				groupAttribute: 'group',
				attributes: [
					{ name: 'foo', description: '', type: 'string' },
					{ name: 'timestamp', description: '', type: 'number' },
				],
			},
			dataset2: {
				name: 'Dataset 2',
				config: {
					datasetId: 'datasetId2',
					datasetType: 'std:agent'
				},
				displayAttribute: 'displayName',
				identityAttribute: 'identifier',
				groupAttribute: 'group',
				attributes: [
					{ name: 'firstname', description: '', type: 'string' },
					{ name: 'lastname', description: '', type: 'string' },
				],
			},
		}

		const connector = createConnector().stdAgentList(
			async (context, input, res) => {
				expect(context).toBeDefined();
				expect(input).toBeDefined();
				expect(res).toBeInstanceOf(ResponseStreamTransform);

				datasetIds.push(input.datasetId);
				receivedSchemas.push(input.datasetSchema);
			}
		);

		await connector._exec(
			"std:agent:list",
			MOCK_CONTEXT,
			{
				datasetIds: ["dataset1", "dataset2"],
				datasetSchemas: mockSchemas
			},
			new PassThrough({ objectMode: true })
		);

		// Ensure datasetIds are handled in order
		expect(datasetIds).toEqual(["dataset1", "dataset2"]);

		// Ensure schema values match
		expect(receivedSchemas).toEqual([
			mockSchemas["dataset1"],
			mockSchemas["dataset2"]
		]);
	});

	it('should execute stdMachineIdentityListHandler', async () => {
		let datasetIds: string[] = [];
		const connector = createConnector().stdMachineIdentityList(async (context, input, res) => {
			expect(context).toBeDefined()
			expect(input).toBeDefined()
			expect(res).toBeInstanceOf(ResponseStreamTransform)
			datasetIds.push(input.datasetId)
		})

		await connector._exec(
			"std:machine-identity:list",
			MOCK_CONTEXT,
			{ datasetIds: ["dataset1", "dataset2"] },
			new PassThrough({ objectMode: true })
		)

		expect(datasetIds).toEqual(["dataset1", "dataset2"])
	})

	it('should execute stdMachineIdentityListHandler with datasetSchemas', async () => {
		const datasetIds: string[] = [];
		const receivedSchemas: (DatasetSchema | undefined)[] = [];

		// Mock dataset schemas for test
		const mockSchemas: Record<string, DatasetSchema> = {
			dataset1: {
				name: 'Dataset 1',
				config: {
					datasetId: 'datasetId1',
					datasetType: 'std:agent'
				},
				displayAttribute: 'name',
				identityAttribute: 'id',
				groupAttribute: 'group',
				attributes: [
					{ name: 'foo', description: '', type: 'string' },
					{ name: 'timestamp', description: '', type: 'number' },
				],
			},
			dataset2: {
				name: 'Dataset 2',
				config: {
					datasetId: 'datasetId2',
					datasetType: 'std:agent'
				},
				displayAttribute: 'displayName',
				identityAttribute: 'identifier',
				groupAttribute: 'group',
				attributes: [
					{ name: 'firstname', description: '', type: 'string' },
					{ name: 'lastname', description: '', type: 'string' },
				],
			},
		}

		const connector = createConnector().stdMachineIdentityList(
			async (context, input, res) => {
				expect(context).toBeDefined();
				expect(input).toBeDefined();
				expect(res).toBeInstanceOf(ResponseStreamTransform);

				datasetIds.push(input.datasetId);
				receivedSchemas.push(input.datasetSchema);
			}
		);

		await connector._exec(
			"std:machine-identity:list",
			MOCK_CONTEXT,
			{
				datasetIds: ["dataset1", "dataset2"],
				datasetSchemas: mockSchemas
			},
			new PassThrough({ objectMode: true })
		);

		// Ensure datasetIds are handled in order
		expect(datasetIds).toEqual(["dataset1", "dataset2"]);

		// Ensure schema values match
		expect(receivedSchemas).toEqual([
			mockSchemas["dataset1"],
			mockSchemas["dataset2"]
		]);
	});

	it('should execute stdResourceListHandler', async () => {
		const connector = createConnector().stdResourceList(async (context, input, res) => {
			expect(context).toBeDefined()
			expect(input).toBeDefined()
			expect(res).toBeInstanceOf(ResponseStreamTransform)
			expect(input.datasetId).toEqual("dataset")
		})

		await connector._exec(
			"std:resource:list",
			MOCK_CONTEXT,
			{ datasetId: "dataset" },
			new PassThrough({ objectMode: true })
		)
	})

	it('should execute stdResourceDeltaHandler with the saved state and lookbackDays', async () => {
		const seen: any[] = []
		const connector = createConnector().stdResourceDelta(async (context, input, res) => {
			expect(res).toBeInstanceOf(ResponseStreamTransform)
			seen.push({ datasetId: input.datasetId, state: input.state, lookbackDays: input.lookbackDays })
		})

		await connector._exec(
			StandardCommand.StdResourceDelta,
			MOCK_CONTEXT,
			{ datasetId: 'audit', state: { cursor: 'c1' } },
			new PassThrough({ objectMode: true })
		)
		await connector._exec(
			StandardCommand.StdResourceDelta,
			MOCK_CONTEXT,
			{ datasetId: 'audit', lookbackDays: 45 },
			new PassThrough({ objectMode: true })
		)

		expect(seen).toEqual([
			{ datasetId: 'audit', state: { cursor: 'c1' }, lookbackDays: undefined },
			{ datasetId: 'audit', state: undefined, lookbackDays: 45 },
		])
	})

	it('passes the audit log target and log types to stdResourceDelta, and leaves them absent elsewhere', async () => {
		const seen: any[] = []
		const connector = createConnector().stdResourceDelta(async (context, input, res) => {
			seen.push({ auditTargets: input.auditTargets, logTypes: input.logTypes })
		})

		await connector._exec(
			StandardCommand.StdResourceDelta,
			MOCK_CONTEXT,
			{ datasetId: 'audit', state: { cursor: 'c1' }, auditTargets: ['salesforce-audit'], logTypes: ['apiEvent'] },
			new PassThrough({ objectMode: true })
		)
		await connector._exec(
			StandardCommand.StdResourceDelta,
			MOCK_CONTEXT,
			{ datasetId: 'accounts' },
			new PassThrough({ objectMode: true })
		)

		expect(seen).toEqual([
			{ auditTargets: ['salesforce-audit'], logTypes: ['apiEvent'] },
			{ auditTargets: undefined, logTypes: undefined },
		])
	})

	it('stamps datasetId on stdResourceDelta outputs and passes saved state through', async () => {
		const out = new PassThrough({ objectMode: true })
		const frames: any[] = []
		out.on('data', (chunk) => frames.push(chunk))
		const connector = createConnector().stdResourceDelta(async (context, input, res) => {
			res.send({ identity: 'aws:cloudtrail:1', resourceId: 'x:audit-record', attributes: {} } as any)
			res.saveState({ cursor: 'c2' })
		})

		await connector._exec(StandardCommand.StdResourceDelta, MOCK_CONTEXT, { datasetId: 'audit' }, out)

		expect(frames).toEqual([
			{ type: 'output', data: { identity: 'aws:cloudtrail:1', resourceId: 'x:audit-record', attributes: {}, datasetId: 'audit' } },
			{ type: 'state', data: { cursor: 'c2' } },
		])
	})

	it('passes lookbackDays to stdResourceList and forwards the state it saves', async () => {
		const out = new PassThrough({ objectMode: true })
		const frames: any[] = []
		out.on('data', (chunk) => frames.push(chunk))
		const seen: any[] = []
		const connector = createConnector().stdResourceList(async (context, input, res) => {
			seen.push({
				datasetId: input.datasetId,
				lookbackDays: input.lookbackDays,
				auditTargets: input.auditTargets,
				logTypes: input.logTypes,
			})
			res.send({ identity: 'aws:cloudtrail:1', resourceId: 'x:audit-record', attributes: {} } as any)
			res.saveState({ cursor: 'c1' })
		})

		await connector._exec(
			StandardCommand.StdResourceList,
			MOCK_CONTEXT,
			{ datasetId: 'audit', lookbackDays: 45, auditTargets: ['cloudtrail'], logTypes: ['management', 'data'] },
			out
		)

		expect(seen).toEqual([
			{ datasetId: 'audit', lookbackDays: 45, auditTargets: ['cloudtrail'], logTypes: ['management', 'data'] },
		])
		expect(frames).toEqual([
			{ type: 'output', data: { identity: 'aws:cloudtrail:1', resourceId: 'x:audit-record', attributes: {}, datasetId: 'audit' } },
			{ type: 'state', data: { cursor: 'c1' } },
		])
	})

	it('passes the saved state to stdResourceList', async () => {
		const seen: any[] = []
		const connector = createConnector().stdResourceList(async (context, input, res) => {
			seen.push({ state: input.state, lookbackDays: input.lookbackDays })
		})

		await connector._exec(
			StandardCommand.StdResourceList,
			MOCK_CONTEXT,
			{ datasetId: 'audit', state: { cursor: 'c1' } },
			new PassThrough({ objectMode: true })
		)

		expect(seen).toEqual([{ state: { cursor: 'c1' }, lookbackDays: undefined }])
	})

	it('should execute stdResourceListHandler with schemas', async () => {
		const mockSchemas: Schema[] = [
			{
				name: 'Bedrock Agent',
				identityAttribute: 'identity',
				displayAttribute: 'name',
				configuration: {
					datasetId: 'aws:bedrock',
					resourceId: 'aws:bedrock-agent',
					resourceType: 'std:agent',
				},
				attributes: [
					{ name: 'identity', description: 'Unique agent identifier', type: 'string' },
					{ name: 'name', description: 'Display name of the agent', type: 'string' },
				],
			},
		]

		const connector = createConnector().stdResourceList(async (context, input, res) => {
			expect(context).toBeDefined()
			expect(input).toBeDefined()
			expect(res).toBeInstanceOf(ResponseStreamTransform)
			expect(input.datasetId).toEqual('aws:bedrock')
			expect(input.schemas).toEqual(mockSchemas)
		})

		await connector._exec(
			'std:resource:list',
			MOCK_CONTEXT,
			{ datasetId: 'aws:bedrock', schemas: mockSchemas },
			new PassThrough({ objectMode: true })
		)
	})

	it('should execute stdResourceDeleteHandler', async () => {
		const connector = createConnector().stdResourceDelete(async (context, input, res) => {
			expect(context).toBeDefined()
			expect(input.identity).toStrictEqual('mockIdentity')
			expect(input.datasetId).toStrictEqual('aws:account')
			expect(input.resourceId).toStrictEqual('aws:iam-role')
			expect(res).toBeInstanceOf(ResponseStreamTransform)
			res.send({
				identity: input.identity,
				datasetId: input.datasetId,
				resourceId: input.resourceId,
				attributes: { id: input.identity },
				deleted: true,
			})
		})

		await connector._exec(
			StandardCommand.StdResourceDelete,
			MOCK_CONTEXT,
			{
				identity: 'mockIdentity',
				datasetId: 'aws:account',
				resourceId: 'aws:iam-role',
			},
			new PassThrough({ objectMode: true }).on('data', (chunk) => {
				expect(chunk.type).toEqual('output')
				expect(chunk.data).toEqual({
					identity: 'mockIdentity',
					datasetId: 'aws:account',
					resourceId: 'aws:iam-role',
					attributes: { id: 'mockIdentity' },
					deleted: true,
				})
			})
		)
	})

	it('should execute stdResourceDisableHandler', async () => {
		const connector = createConnector().stdResourceDisable(async (context, input, res) => {
			expect(context).toBeDefined()
			expect(input.identity).toStrictEqual('mockIdentity')
			expect(input.datasetId).toStrictEqual('aws:account')
			expect(input.resourceId).toStrictEqual('aws:iam-role')
			expect(res).toBeInstanceOf(ResponseStreamTransform)
			res.send({
				identity: input.identity,
				datasetId: input.datasetId,
				resourceId: input.resourceId,
				attributes: { id: input.identity },
				disabled: true,
			})
		})

		await connector._exec(
			StandardCommand.StdResourceDisable,
			MOCK_CONTEXT,
			{
				identity: 'mockIdentity',
				datasetId: 'aws:account',
				resourceId: 'aws:iam-role',
			},
			new PassThrough({ objectMode: true }).on('data', (chunk) => {
				expect(chunk.type).toEqual('output')
				expect(chunk.data).toEqual({
					identity: 'mockIdentity',
					datasetId: 'aws:account',
					resourceId: 'aws:iam-role',
					attributes: { id: 'mockIdentity' },
					disabled: true,
				})
			})
		)
	})

	it('should execute stdResourceEnableHandler', async () => {
		const connector = createConnector().stdResourceEnable(async (context, input, res) => {
			expect(context).toBeDefined()
			expect(input.identity).toStrictEqual('mockIdentity')
			expect(input.datasetId).toStrictEqual('aws:account')
			expect(input.resourceId).toStrictEqual('aws:iam-role')
			expect(res).toBeInstanceOf(ResponseStreamTransform)
			res.send({
				identity: input.identity,
				datasetId: input.datasetId,
				resourceId: input.resourceId,
				attributes: { id: input.identity },
				disabled: false,
			})
		})

		await connector._exec(
			StandardCommand.StdResourceEnable,
			MOCK_CONTEXT,
			{
				identity: 'mockIdentity',
				datasetId: 'aws:account',
				resourceId: 'aws:iam-role',
			},
			new PassThrough({ objectMode: true }).on('data', (chunk) => {
				expect(chunk.type).toEqual('output')
				expect(chunk.data).toEqual({
					identity: 'mockIdentity',
					datasetId: 'aws:account',
					resourceId: 'aws:iam-role',
					attributes: { id: 'mockIdentity' },
					disabled: false,
				})
			})
		)
	})

	it('should execute custom handler', async () => {
		const customCommandType = 'mock:custom:command'

		const connector = createConnector().command(customCommandType, async (context, input, res) => {
			expect(context).toBeDefined()
			expect(input).toBeUndefined()
			expect(res).toBeInstanceOf(ResponseStream)
		})

		await connector._exec(customCommandType, MOCK_CONTEXT, undefined, new PassThrough({ objectMode: true }))
	})

	it('should customizer handler handle output with mixed response types', async () => {
		const connector = createConnector()
		.stdTestConnection(async (context, input, res) => {
			expect(input).toEqual({})

			res.keepAlive()
			res.send({})
		})

		const customizer = createConnectorCustomizer()
		.beforeStdTestConnection(async (context, input) => {
			expect(input).toEqual({})
			return input
		})
		.afterStdTestConnection(async (context, output) => {
			expect(output).toEqual({})
			return output
		})

		await connector._exec(StandardCommand.StdTestConnection, MOCK_CONTEXT, {},
			new PassThrough({ objectMode: true }).on('data', (chunk) => {
				if (chunk.type == 'keepAlive') {
					expect(chunk.data).toEqual({})
				}
				if (chunk.type == 'data') {
					expect(chunk.data).toEqual({})
				}
		}), customizer)
	})

	it('should customizer handler customize input and output', async () => {
		const connector = createConnector()
		.stdAccountCreate(async (context, input, res) => {
			expect(input).toEqual({
				attributes: {
					firstname: 'jane',
					lastname: 'doe'
				}
			})
			res.send({
				identity: 'jane.doe',
				attributes: input.attributes
			})
		})

		const customizer = createConnectorCustomizer()
			.beforeStdAccountCreate(async (context, input) => {
				expect(input).toEqual({
					attributes: {
						firstname: 'john',
						lastname: 'doe'
					}
				})
				input.attributes.firstname = 'jane'
				return input
			})
			.afterStdAccountCreate(async (context, output) => {
				expect(output).toEqual({
					identity: 'jane.doe',
					attributes: {
						firstname: 'jane',
						lastname: 'doe'
					}
				})
				output.attributes.location = 'austin'
				return output
			})

		await connector._exec(StandardCommand.StdAccountCreate, MOCK_CONTEXT, {
			attributes: {
				firstname: 'john',
				lastname: 'doe'
			}
		}, new PassThrough({ objectMode: true }).on('data', (chunk) => expect(chunk).toEqual({
			"type": "output",
			"data": {
				identity: 'jane.doe',
				attributes: {
					firstname: 'jane',
					lastname: 'doe',
					location: 'austin'
				}
			},
		})), customizer)
	})

	it('should execute custom handler with save state', async () => {
		const customCommandType = 'mock:custom:command'

		const connector = createConnector().command(customCommandType, async (context, input, res) => {
			expect(context).toBeDefined()
			expect(input).toBeUndefined()
			expect(res).toBeInstanceOf(ResponseStream)

			res.saveState({newState: 'value'})
		})

		await connector._exec(customCommandType, MOCK_CONTEXT, undefined, new PassThrough({ objectMode: true }).on('data', (chunk) => {
			expect(chunk).toEqual({
				type: 'state',
				data: {
					newState: 'value'
				}
			})
		}))

	})

	it('should execute custom handler with connector request', async () => {
		createConnector().command('mock:custom:command', async (context, input, res) => {
			expect(context).toBeDefined()
			expect(input).toBeUndefined()
			expect(res).toBeInstanceOf(ResponseStream)

			let config = await context.reloadConfig()
			expect(config).toEqual({})
		})
	})
})

describe('connector errors', () => {
	it('should throw error when handler does not exist', async () => {
		const connector = createConnector()

		try {
			await connector._exec(
				StandardCommand.StdTestConnection,
				MOCK_CONTEXT,
				undefined,
				new PassThrough({ objectMode: true })
			)
		} catch (e) {
			expect(e).toStrictEqual(new Error(`unsupported command: ${StandardCommand.StdTestConnection}`))
		}
	})

	it('should connector error be handled gracefully', async () => {
		const connector = createConnector()
		.stdTestConnection(async (context, input, res) => {
			throw new Error('Error from connector')
		})

		try {
			await connector._exec(StandardCommand.StdTestConnection, MOCK_CONTEXT, undefined,
				new PassThrough({ objectMode: true }).on('data', (chunk) => {throw new Error('no data should be received here')}))
			throw new Error('connector execution should not work')
		} catch (e) {
			expect(e).toStrictEqual(new Error('Error from connector'))
		}
	})

	it('should customizer before handler error be handled gracefully', async () => {
		const connector = createConnector()
		.stdTestConnection(async (context, input, res) => {
			res.send({})
		})

		const customizer = createConnectorCustomizer()
			.beforeStdTestConnection(async (context, input) => {
				throw new Error('Error from customizer after handler')
			})

		try {
			await connector._exec(StandardCommand.StdTestConnection, MOCK_CONTEXT, undefined,
				new PassThrough({ objectMode: true }).on('data', (chunk) => {throw new Error('no data should be received here')}), customizer)

			throw new Error('connector execution should not work')
		} catch (e) {
			expect(e).toStrictEqual(new Error('Error from customizer after handler'))
		}
	})

	it('should customizer after handler error be handled gracefully', async () => {
		const connector = createConnector()
		.stdTestConnection(async (context, input, res) => {
			res.send({})
		})

		const customizer = createConnectorCustomizer()
			.afterStdTestConnection(async (context, output) => {
				throw new Error('Error from customizer before handler')
			})

		try {
			await connector._exec(StandardCommand.StdTestConnection, MOCK_CONTEXT, undefined,
				new PassThrough({ objectMode: true }).on('data', (chunk) => {
          throw new Error('no data should be received here')
        }), customizer)

			throw new Error('connector execution should not work')
		} catch (e) {
			expect(e).toStrictEqual(new Error('Error from customizer before handler'))
		}
	})
})

describe('read config', () => {
	it('should parse config from base64 encoded string env var', async () => {
		process.env.CONNECTOR_CONFIG = 'eyJrZXkiOiJ2YWx1ZSJ9'


		expect(await readConfig()).toStrictEqual({ key: 'value' })
	})

	it('should throw error when config env var is missing', async () => {
		delete process.env.CONNECTOR_CONFIG

		try {
			await readConfig()
		} catch (e) {
			expect(e).toStrictEqual(new Error(`unexpected runtime error: missing connector config`))
		}
	})

	it('should throw error when config env var cannot be parsed', async () => {
		process.env.CONNECTOR_CONFIG = '1234567890'

		try {
			await readConfig()
		} catch (e) {
			expect(e).toStrictEqual(new Error(`unexpected runtime error: failed to parse connector config`))
		}
	})
})

describe('secret scan datasets', () => {
	const DATASET = 'example:secrets-items'
	const OTHER_DATASET = 'example:secrets-pages'
	// What the platform sends for a scan dataset: the stored input of the scan.
	const scanInput = {
		datasetId: DATASET,
		scanTargets: ['items'],
		stateful: true as const,
		contractVersion: 1,
		rulesVersion: 'r1',
	}
	const sink = () => {
		const frames: any[] = []
		const stream = new PassThrough({ objectMode: true }).on('data', (f) => frames.push(f))
		return { stream, frames }
	}
	const location = { type: 'T', source: 's', scanTarget: 'items', recordType: 'r', recordId: '1', field: 'f', displayId: '1', visibility: 'internal' as const }
	const unit = (text: string) => ({ unitId: 'u1', location, content: { encoding: 'utf8' as const, text }, mimeType: 'text/plain' })
	const deltaOnly = (delta: any) => createConnector().secretScanDataset(DATASET, { full: async () => {}, delta })

	it('lists the registered scan datasets and does not register them as commands', () => {
		const connector = createConnector()
			.secretScanDataset(DATASET, { full: async () => {} })
			.secretScanDataset(OTHER_DATASET, { full: async () => {}, delta: async () => {} })
		expect(connector.secretScanDatasets).toEqual([DATASET, OTHER_DATASET])
		expect(connector.handlers.has(StandardCommand.StdResourceList)).toBe(false)
		expect(connector.handlers.has(StandardCommand.StdResourceDelta)).toBe(false)
	})

	it('refuses a registration without a dataset id or a full scan handler', () => {
		expect(() => createConnector().secretScanDataset('', { full: async () => {} })).toThrow('non-empty string')
		expect(() => createConnector().secretScanDataset(DATASET, {} as any)).toThrow(`secret scan dataset ${DATASET} needs a full scan handler`)
		expect(() => createConnector().secretScanDataset(DATASET, { full: async () => {}, delta: 'x' as any })).toThrow('invalid delta scan handler')
	})

	it('runs std:resource:list on a scan dataset as its full scan', async () => {
		const ran: string[] = []
		const connector = createConnector().secretScanDataset(DATASET, {
			full: async (context, input, res) => {
				ran.push('full')
				expect(res).toBeInstanceOf(ScanResponse)
				expect((res as any).send).toBeUndefined()
				await res.scan(unit('secret content'))
				res.saveState({ targets: { items: { cursor: 'c' } } })
			},
			delta: async () => {
				ran.push('delta')
			},
		})
		const { stream, frames } = sink()
		await connector._exec(StandardCommand.StdResourceList, MOCK_CONTEXT, scanInput, stream)
		expect(ran).toEqual(['full'])
		expect(frames.map((f) => f.type)).toEqual(['scanUnit', 'state'])
		expect(frames[0].data.content.text).toBe('secret content')
	})

	it('runs std:resource:delta on a scan dataset as its delta scan, with the prepared input', async () => {
		const seen: any[] = []
		const connector = createConnector().secretScanDataset(DATASET, {
			full: async () => {
				seen.push('full')
			},
			delta: async (context, input, res) => {
				seen.push(input)
				expect(res).toBeInstanceOf(ScanResponse)
				res.saveState(input.state)
			},
		})
		const state = { v: 1, targets: { items: { cursor: 'c' } } }
		const { stream, frames } = sink()
		await connector._exec(StandardCommand.StdResourceDelta, MOCK_CONTEXT, { ...scanInput, state, maxUnits: 3, lookbackDays: 7 }, stream)
		expect(seen).toEqual([{ ...scanInput, state, maxUnits: 3, lookbackDays: 7 }])
		expect(frames).toEqual([{ type: 'state', data: state }])
	})

	it('passes scanTargets through as the platform sent them', async () => {
		const targets: string[][] = []
		const connector = createConnector().secretScanDataset(DATASET, {
			full: async (context, input) => {
				targets.push(input.scanTargets)
			},
		})
		const { stream } = sink()
		await connector._exec(StandardCommand.StdResourceList, MOCK_CONTEXT, scanInput, stream)
		await connector._exec(StandardCommand.StdResourceList, MOCK_CONTEXT, { ...scanInput, scanTargets: ['other'] }, stream)
		expect(targets).toEqual([['items'], ['other']])
	})

	it('runs std:resource:list on another dataset with the stdResourceList handler, next to scan datasets', async () => {
		const ran: string[] = []
		const connector = createConnector()
			.stdResourceList(async (context, input, res) => {
				ran.push(`list:${input.datasetId}`)
				expect(res).not.toBeInstanceOf(ScanResponse)
				res.send({ identity: 'g1', resourceId: 'group', attributes: {} } as any)
			})
			.secretScanDataset(DATASET, {
				full: async () => {
					ran.push('full')
				},
			})
		const { stream, frames } = sink()
		await connector._exec(StandardCommand.StdResourceList, MOCK_CONTEXT, { datasetId: 'example:groups' }, stream)
		await connector._exec(StandardCommand.StdResourceList, MOCK_CONTEXT, scanInput, stream)
		expect(ran).toEqual(['list:example:groups', 'full'])
		expect(frames[0]).toEqual({ type: 'output', data: { identity: 'g1', resourceId: 'group', attributes: {}, datasetId: 'example:groups' } })
	})

	it('runs std:resource:delta on an unregistered dataset with its normal handler', async () => {
		let ran = ''
		const connector = createConnector()
			.command(StandardCommand.StdResourceDelta, async (context, input, res) => {
				ran = input.datasetId
				expect(res).not.toBeInstanceOf(ScanResponse)
			})
			.secretScanDataset(DATASET, { full: async () => {}, delta: async () => {} })
		const { stream } = sink()
		await connector._exec(StandardCommand.StdResourceDelta, MOCK_CONTEXT, { datasetId: 'example:groups' }, stream)
		expect(ran).toBe('example:groups')
	})

	it('fails std:resource:list on an unregistered dataset without a stdResourceList handler as unsupported', async () => {
		const connector = createConnector().secretScanDataset(DATASET, { full: async () => {} })
		const { stream } = sink()
		await expect(connector._exec(StandardCommand.StdResourceList, MOCK_CONTEXT, { ...scanInput, datasetId: 'example:groups' }, stream))
			.rejects.toThrow('unsupported command: std:resource:list')
	})

	it('fails std:resource:delta on a scan dataset without a delta handler as unsupported', async () => {
		let ran = false
		const connector = createConnector()
			.command(StandardCommand.StdResourceDelta, async () => {
				ran = true
			})
			.secretScanDataset(DATASET, { full: async () => {} })
		const { stream } = sink()
		await expect(connector._exec(StandardCommand.StdResourceDelta, MOCK_CONTEXT, scanInput, stream)).rejects.toThrow(
			`unsupported command: std:resource:delta on scan dataset ${DATASET}`
		)
		expect(ran).toBe(false)
	})

	it.each([
		['missing', undefined],
		['zero', 0],
		['negative', -1],
		['fractional', 1.5],
		['a string', '1'],
		['null', null],
	])('refuses a scan dataset input whose contractVersion is %s', async (_name, contractVersion) => {
		let ran = false
		const connector = createConnector()
			.stdResourceList(async () => {
				ran = true
			})
			.secretScanDataset(DATASET, {
				full: async () => {
					ran = true
				},
				delta: async () => {
					ran = true
				},
			})
		const input: any = { ...scanInput, contractVersion }
		if (contractVersion === undefined) {
			delete input.contractVersion
		}
		const { stream, frames } = sink()
		await expect(connector._exec(StandardCommand.StdResourceList, MOCK_CONTEXT, input, stream)).rejects.toThrow(
			`std:resource:list on scan dataset ${DATASET} was not prepared as a secret scan`
		)
		await expect(connector._exec(StandardCommand.StdResourceDelta, MOCK_CONTEXT, input, stream)).rejects.toThrow(
			`std:resource:delta on scan dataset ${DATASET} was not prepared as a secret scan`
		)
		expect(ran).toBe(false)
		expect(frames).toEqual([])
	})

	it('accepts a later contractVersion', async () => {
		let ran = false
		const connector = createConnector().secretScanDataset(DATASET, {
			full: async () => {
				ran = true
			},
		})
		const { stream } = sink()
		await connector._exec(StandardCommand.StdResourceList, MOCK_CONTEXT, { ...scanInput, contractVersion: 2 }, stream)
		expect(ran).toBe(true)
	})

	it('never runs customizer hooks on a scan dataset and warns that the customizer is not applied', async () => {
		const seen: string[] = []
		const connector = createConnector().secretScanDataset(DATASET, {
			full: async (context, input, res) => {
				seen.push(`full:${(input as any).customized ?? false}`)
				await res.scan(unit('secret content'))
			},
		})
		const customizer = createConnectorCustomizer()
		customizer.handlers.set(customizer.handlerKey(CustomizerType.Before, StandardCommand.StdResourceList), async (_c: any, i: any) => {
			seen.push('before')
			return { ...i, customized: true }
		})
		customizer.handlers.set(customizer.handlerKey(CustomizerType.After, StandardCommand.StdResourceList), async (_c: any, o: any) => {
			seen.push('after')
			return o
		})
		const warn = jest.spyOn(logger, 'warn').mockImplementation(() => logger)
		try {
			const { stream, frames } = sink()
			await connector._exec(StandardCommand.StdResourceList, MOCK_CONTEXT, scanInput, stream, customizer)
			expect(seen).toEqual(['full:false'])
			expect(frames.map((f) => f.type)).toEqual(['scanUnit'])
			expect(frames[0].data.content.text).toBe('secret content')
			expect(warn).toHaveBeenCalledWith(`customizer is not applied to std:resource:list on scan dataset ${DATASET}`)
		} finally {
			warn.mockRestore()
		}
	})

	it('still runs customizers on std:resource:list for other datasets', async () => {
		const connector = createConnector()
			.stdResourceList(async (context, input, res) => {
				res.send({ identity: 'g1', resourceId: 'group', attributes: {} } as any)
			})
			.secretScanDataset(DATASET, { full: async () => {} })
		const customizer = createConnectorCustomizer()
		customizer.handlers.set(customizer.handlerKey(CustomizerType.After, StandardCommand.StdResourceList), async (_c: any, o: any) => ({
			...o,
			customized: true,
		}))
		const { stream, frames } = sink()
		await connector._exec(StandardCommand.StdResourceList, MOCK_CONTEXT, { datasetId: 'example:groups' }, stream, customizer)
		expect(frames[0].data.customized).toBe(true)
	})

	it('passes maxUnitBytes from the input to the ScanResponse', async () => {
		const connector = deltaOnly(async (context: any, input: any, res: ScanResponse) => {
			await res.scan(unit('z'.repeat(40000)))
		})
		const { stream, frames } = sink()
		await connector._exec(StandardCommand.StdResourceDelta, MOCK_CONTEXT, { ...scanInput, maxUnitBytes: 16384 }, stream)
		expect(frames.length).toBeGreaterThan(1)
		frames.forEach((f) => expect(Buffer.byteLength(f.data.content.text)).toBeLessThanOrEqual(16384))
	})

	it('passes maxBlobBytes from the input to the ScanResponse', async () => {
		const results: any[] = []
		const connector = deltaOnly(async (context: any, input: any, res: ScanResponse) => {
			for (const size of [100, 101]) {
				results.push(
					await res.scan({
						unitId: `u${size}`,
						location: { ...location, field: 'files/a/f.bin' },
						content: { encoding: 'base64', text: Buffer.alloc(size).toString('base64') },
						mimeType: 'application/octet-stream',
					})
				)
			}
		})
		const { stream, frames } = sink()
		await connector._exec(StandardCommand.StdResourceDelta, MOCK_CONTEXT, { ...scanInput, maxBlobBytes: 100 }, stream)
		expect(results).toEqual([{ accepted: true, chunks: 1 }, { accepted: false, chunks: 0, skipped: 'oversize' }])
		expect(frames.map((f) => f.data.sizeBytes)).toEqual([100])
	})

	it('passes extraction from the input to the ScanResponse, so files are refused when files is false', async () => {
		const results: any[] = []
		const connector = deltaOnly(async (context: any, input: any, res: ScanResponse) => {
			const file = { unitId: 'u1', location: { ...location, field: 'files/a/notes.txt' }, name: 'notes.txt', mimeType: 'text/plain' }
			results.push(await res.scanFile(file, Buffer.from('a file')))
			results.push(await res.scanFile({ ...file, name: 'runbook.pdf', mimeType: 'application/pdf' }, Buffer.from('%PDF')))
		})
		const { stream, frames } = sink()
		await connector._exec(StandardCommand.StdResourceDelta, MOCK_CONTEXT, { ...scanInput, extraction: { files: false } }, stream)
		await connector._exec(StandardCommand.StdResourceDelta, MOCK_CONTEXT, { ...scanInput, extraction: { pdf: true } }, stream)
		expect(results).toEqual([
			{ accepted: false, chunks: 0, skipped: 'unlicensed' },
			{ accepted: false, chunks: 0, skipped: 'unlicensed' },
			{ accepted: true, chunks: 1 },
			{ accepted: true, chunks: 1 },
		])
		expect(frames.map((f) => f.data.content.kind)).toEqual(['file', 'file'])
	})

	it('lets a later registration of the same dataset replace its handlers', async () => {
		let ran = ''
		const connector = createConnector()
			.secretScanDataset(DATASET, {
				full: async () => {
					ran = 'first'
				},
			})
			.secretScanDataset(DATASET, {
				full: async () => {
					ran = 'second'
				},
			})
		const { stream } = sink()
		await connector._exec(StandardCommand.StdResourceList, MOCK_CONTEXT, scanInput, stream)
		expect(ran).toBe('second')
	})

	it('matches the dataset id exactly', async () => {
		const connector = createConnector().secretScanDataset(DATASET, { full: async () => {} })
		const { stream } = sink()
		await expect(connector._exec(StandardCommand.StdResourceList, MOCK_CONTEXT, { ...scanInput, datasetId: DATASET.toUpperCase() }, stream))
			.rejects.toThrow('unsupported command: std:resource:list')
	})

	it('does not route other resource commands on a scan dataset to the scan path', async () => {
		const connector = createConnector().secretScanDataset(DATASET, { full: async () => {} })
		const { stream } = sink()
		await expect(connector._exec(StandardCommand.StdResourceDelete, MOCK_CONTEXT, scanInput, stream)).rejects.toThrow(
			'unsupported command: std:resource:delete'
		)
	})

	it('rejects the removed secret scan command types', async () => {
		const connector = createConnector().secretScanDataset(DATASET, { full: async () => {}, delta: async () => {} })
		const { stream } = sink()
		await expect(connector._exec('std:secret-scan:full', MOCK_CONTEXT, scanInput, stream)).rejects.toThrow('unsupported command: std:secret-scan:full')
		await expect(connector._exec('std:secret-scan:delta', MOCK_CONTEXT, scanInput, stream)).rejects.toThrow('unsupported command: std:secret-scan:delta')
	})

	it('releases its stream listeners when the handler returns or throws', async () => {
		const { stream } = sink()
		const before = stream.listenerCount('error')
		await createConnector()
			.secretScanDataset(DATASET, { full: async () => {} })
			._exec(StandardCommand.StdResourceList, MOCK_CONTEXT, scanInput, stream)
		await expect(
			deltaOnly(async () => {
				throw new Error('boom')
			})._exec(StandardCommand.StdResourceDelta, MOCK_CONTEXT, scanInput, stream)
		).rejects.toThrow('boom')
		expect(stream.listenerCount('error')).toBe(before)
	})

	it('leaves customizers working for other commands', async () => {
		const connector = createConnector().stdTestConnection(async (context, input, res) => {
			res.send({})
		})
		const customizer = createConnectorCustomizer().afterStdTestConnection(async (context, output) => ({ ...output, customized: true }))
		const { stream, frames } = sink()
		await connector._exec(StandardCommand.StdTestConnection, MOCK_CONTEXT, {}, stream, customizer)
		expect(frames[0]).toEqual({ type: 'output', data: { customized: true } })
	})
})
