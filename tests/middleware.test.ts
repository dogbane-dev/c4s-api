import { afterEach, describe, expect, it, mock } from 'bun:test'
import { createC4SClient } from '../src/client/client'
import { baseGetC4SStudioClips } from '../src/sdk-core/studio-clips'

const NativeResponse = globalThis.Response

afterEach(() => {
	globalThis.Response = NativeResponse
})

const replaceResponseConstructor = () => {
	globalThis.Response = class Response extends NativeResponse {}
}

describe('Remix redirect middleware', () => {
	it('passes through responses created by another Response constructor', async () => {
		const response = new NativeResponse(JSON.stringify({ success: true }), {
			headers: { 'content-type': 'application/json' },
		})
		const fetch = mock(async () => response)
		const client = createC4SClient({ fetch })

		replaceResponseConstructor()

		const result = await client.GET('/clips/ajax/categoriesdropdown')

		expect(result.response).toBe(response)
		expect(result.data).toEqual({ success: true })
	})

	it('normalizes a response after following a Remix redirect', async () => {
		const redirectResponse = new NativeResponse(null, {
			headers: {
				'x-remix-redirect': '/clips/ajax/categoriesdropdown',
				'x-remix-status': '302',
			},
		})
		const finalResponse = new NativeResponse(
			JSON.stringify({ success: true }),
			{
				headers: { 'content-type': 'application/json' },
			},
		)
		const responses = [redirectResponse, finalResponse]
		const fetch = mock(async () => {
			const response = responses.shift()
			if (!response) {
				throw new Error('Unexpected request')
			}
			return response
		})
		const client = createC4SClient({ fetch })

		replaceResponseConstructor()

		const result = await client.GET('/clips/ajax/categoriesdropdown')

		expect(fetch).toHaveBeenCalledTimes(2)
		expect(result.response).toBeInstanceOf(globalThis.Response)
		expect(result.data).toEqual({ success: true })
	})

	const getStudioClipsRequestPaths = async (
		language: 'en' | undefined,
		redirects: string[],
	) => {
		const paths: string[] = []
		const client = createC4SClient({
			fetch: async (request) => {
				const url = new URL(request.url)
				expect(url.searchParams.get('onlyClips')).toBe('true')
				paths.push(url.pathname)
				const redirect = redirects.shift()
				return redirect
					? new NativeResponse(null, {
							status: 204,
							headers: {
								'x-remix-redirect': redirect,
								'x-remix-status': '301',
							},
						})
					: NativeResponse.json({ clips: [] })
			},
		})
		await baseGetC4SStudioClips(
			{
				id: 1,
				language,
				slug: 'old-slug',
				categoryId: 4,
				page: 2,
				sort: 'recommended',
				search: 'ball gag',
				onlyClips: true,
			},
			client,
		)
		return paths
	}

	it.each([
		'en',
		undefined,
	] as const)('keeps studio clip options when the slug is corrected - language %p', async (language) => {
		const paths = await getStudioClipsRequestPaths(language, [
			'/studio/1/new-slug',
		])

		expect(paths).toHaveLength(2)
		expect(paths[0]).toEndWith('/4/2/recommended/Limit24/search/ball%20gag')
		expect(paths[1]).toBe(paths[0].replace('old-slug', 'new-slug'))
	})

	it('does not loop when redirected to the same studio slug', async () => {
		const paths = await getStudioClipsRequestPaths('en', ['/studio/1/old-slug'])

		expect(paths).toHaveLength(2)
		expect(paths[1]).toBe('/studio/1/old-slug')
	})
})
