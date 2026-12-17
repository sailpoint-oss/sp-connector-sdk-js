/* Copyright (c) 2021. SailPoint Technologies, Inc. All rights reserved. */

import { Connector, createConnector } from './connector'
import { readConfig } from './config'
import { DatasetSchema, Schema, StandardCommand } from './commands'
import { PassThrough } from 'stream'
import { finished } from 'stream/promises'
import { Response, ResponseStream, ResponseStreamTransform } from './response'
import { major } from 'semver'

import packageJson from '../package.json'
import { createConnectorCustomizer } from './connector-customizer'
import {
	Context,
	AssumeAwsRoleRequest,
	AssumeAwsRoleResponse,
	OAuth2AccessTokenRequest,
	OAuth2AccessTokenResponse,
} from './connector-handler'
import path from 'path'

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

	describe('checkpoint', () => {
		const collectFrames = () => {
			const frames: any[] = []
			const stream = new PassThrough({ objectMode: true }).on('data', (chunk) => frames.push(chunk))
			return { frames, stream }
		}

		const account = (identity: string) => ({ identity, attributes: {} })

		it('should write checkpoint frames in order with sent outputs', async () => {
			const connector = createConnector().stdAccountList(async (context, input, res) => {
				res.send(account('a'))
				res.send(account('b'))
				res.checkpoint({ cursor: 'b' })
				res.send(account('c'))
				res.checkpoint({ cursor: 'c' })
			})

			const { frames, stream } = collectFrames()
			await connector._exec(StandardCommand.StdAccountList, MOCK_CONTEXT, {}, stream)
			stream.end()
			await finished(stream)

			expect(frames).toEqual([
				{ type: 'output', data: account('a') },
				{ type: 'output', data: account('b') },
				{ type: 'checkpoint', data: { value: { cursor: 'b' } } },
				{ type: 'output', data: account('c') },
				{ type: 'checkpoint', data: { value: { cursor: 'c' } } },
			])
		})

		it('should keep checkpoint frames behind outputs still in an async after customizer', async () => {
			const connector = createConnector().stdAccountList(async (context, input, res) => {
				res.send(account('a'))
				res.checkpoint({ cursor: 'a' })
				res.send(account('b'))
				res.checkpoint({ cursor: 'b' })
			})

			const afterHandler = jest.fn(async (context: Context, output: any) => {
				await new Promise((resolve) => setTimeout(resolve, 5))
				return { ...output, attributes: { customized: true } }
			})
			const customizer = createConnectorCustomizer().afterStdAccountList(afterHandler)

			const { frames, stream } = collectFrames()
			await connector._exec(StandardCommand.StdAccountList, MOCK_CONTEXT, {}, stream, customizer)
			stream.end()
			await finished(stream)

			expect(frames).toEqual([
				{ type: 'output', data: { identity: 'a', attributes: { customized: true } } },
				{ type: 'checkpoint', data: { value: { cursor: 'a' } } },
				{ type: 'output', data: { identity: 'b', attributes: { customized: true } } },
				{ type: 'checkpoint', data: { value: { cursor: 'b' } } },
			])
			expect(afterHandler).toHaveBeenCalledTimes(2)
		})

		it('should snapshot the checkpoint value at call time', async () => {
			const connector = createConnector().stdAccountList(async (context, input, res) => {
				const cursor = { after: 'a' }
				res.send(account('a'))
				res.checkpoint(cursor)
				// Reuse the same object while the earlier frames are still in the after customizer
				cursor.after = 'b'
				res.send(account('b'))
				res.checkpoint(cursor)
			})

			const customizer = createConnectorCustomizer().afterStdAccountList(async (context, output) => {
				await new Promise((resolve) => setTimeout(resolve, 5))
				return output
			})

			const { frames, stream } = collectFrames()
			await connector._exec(StandardCommand.StdAccountList, MOCK_CONTEXT, {}, stream, customizer)
			stream.end()
			await finished(stream)

			expect(frames.filter((f) => f.type === 'checkpoint')).toEqual([
				{ type: 'checkpoint', data: { value: { after: 'a' } } },
				{ type: 'checkpoint', data: { value: { after: 'b' } } },
			])
		})

		it('should throw at the call site for a value that cannot be serialised', () => {
			const res = new ResponseStream<any>(new PassThrough({ objectMode: true }))
			const circular: any = {}
			circular.self = circular

			expect(() => res.checkpoint(circular)).toThrow(TypeError)
			expect(() => res.checkpoint({ count: BigInt(1) })).toThrow(TypeError)
		})

		it('should ignore checkpoint(undefined)', async () => {
			const { frames, stream } = collectFrames()
			const res = new ResponseStream<any>(stream)

			res.checkpoint(undefined)
			res.checkpoint(null)
			stream.end()
			await finished(stream)

			expect(frames).toEqual([{ type: 'checkpoint', data: { value: null } }])
		})

		it('should pass the resume input through to the handler', async () => {
			let received: unknown
			const connector = createConnector().stdAccountList(async (context, input, res) => {
				received = input.__checkpoint
			})

			await connector._exec(StandardCommand.StdAccountList, MOCK_CONTEXT, { __checkpoint: { cursor: 'b' } },
				new PassThrough({ objectMode: true }))

			expect(received).toEqual({ cursor: 'b' })
		})

		it('should forward checkpoint through ResponseStreamTransform without transforming it', async () => {
			const { frames, stream } = collectFrames()
			const res = new ResponseStreamTransform<any, any>(new ResponseStream<any>(stream), (v) => ({ ...v, datasetId: 'ds' }))

			res.send(account('a'))
			res.checkpoint({ cursor: 'a' })
			stream.end()
			await finished(stream)

			expect(frames).toEqual([
				{ type: 'output', data: { ...account('a'), datasetId: 'ds' } },
				{ type: 'checkpoint', data: { value: { cursor: 'a' } } },
			])
		})

		it('should call checkpoint on a custom inner Response implementation', () => {
			const inner: Response<any> = {
				send: jest.fn(),
				saveState: jest.fn(),
				keepAlive: jest.fn(),
				patchConfig: jest.fn(),
				checkpoint: jest.fn(),
			}
			const res = new ResponseStreamTransform<any, any>(inner, (v) => ({ ...v, datasetId: 'ds' }))

			res.checkpoint({ cursor: 'a' })

			expect(inner.checkpoint).toHaveBeenCalledWith({ cursor: 'a' })
		})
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
