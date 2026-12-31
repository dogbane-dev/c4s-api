import type { Middleware } from 'openapi-fetch'
import { getC4SClipUrlFromId } from '../shared/c4s-url'
import {
	C4SClipNotFoundError,
	C4SStudioNotFoundError,
	parseRemixBody,
} from './utils'

const isResponseFromCurrentRealm = (value: unknown): boolean =>
	value instanceof Response

const STUDIO_CLIPS_SCHEMA_PATH =
	'/{language}/studio/{studioId}/{studioSlug}/{category}/{page}/{sort}/Limit24/search/{search}'

// When a studio slug is missing or outdated, the site redirects to the bare
// studio page, dropping category, page, sort, and search. Keep the requested
// path and only swap in the corrected slug.
const getRedirectPathname = (
	schemaPath: string,
	requestPathname: string,
	remixRedirect: string,
): string => {
	if (schemaPath !== STUDIO_CLIPS_SCHEMA_PATH) return remixRedirect

	const redirectMatch = remixRedirect.match(
		/^(?:\/[a-z-]+)?\/studio\/(\d+)\/([^/?#]+)\/?$/i,
	)
	const requestMatch = requestPathname.match(
		/^((?:\/[a-z-]+)?\/studio\/(\d+)\/)([^/]+)(\/.+)$/i,
	)
	if (!redirectMatch || !requestMatch) return remixRedirect

	const [, redirectStudioId, redirectSlug] = redirectMatch
	const [, prefix, studioId, slug, rest] = requestMatch

	// same slug means the slug was not the problem - follow the redirect as is,
	// otherwise the same request would be repeated forever
	if (redirectStudioId !== studioId || redirectSlug === slug) {
		return remixRedirect
	}

	return `${prefix}${redirectSlug}${rest}`
}

// recursively follow redirects
const handleRedirect = async (
	schemaPath: string,
	request: Request,
	response: Response,
	fetch: typeof globalThis.fetch,
): Promise<Response | undefined> => {
	const remixRedirect = response.headers.get('x-remix-redirect')
	const remixStatus = response.headers.get('x-remix-status')

	const redirectStatues = ['302', '301']

	// base case - no redirect
	if (
		!remixRedirect ||
		!remixStatus ||
		!redirectStatues.includes(remixStatus)
	) {
		return
	}

	if (schemaPath === '/{language}/studio/{studioId}/{clipId}/{clipSlug}') {
		// trying to redirect to home so studio was not found at all
		if (remixRedirect === '/') {
			throw new C4SStudioNotFoundError()
		}
		// trying to redirect to a studio so the clip was not found but studio was
		if (remixRedirect.match(/^\/studio\/\d+$/)) {
			throw new C4SClipNotFoundError()
		}
		// redirecting to category page, means studio was not found due to removal
		if (remixRedirect.match(/^\/clips\/category\/\d+\//)) {
			throw new C4SClipNotFoundError()
		}
	}
	if (schemaPath === '/{language}/studio/{studioId}/{studioSlug}') {
		if (remixRedirect === '/') {
			throw new C4SStudioNotFoundError()
		}
		// redirecting to category page, means studio was not found due to removal
		if (remixRedirect.match(/^\/clips\/category\/\d+\//)) {
			throw new C4SStudioNotFoundError()
		}
	}

	const url = new URL(request.url)
	url.pathname = getRedirectPathname(schemaPath, url.pathname, remixRedirect)
	const newUrl = url.toString()
	const newRequest = new Request(newUrl, request)
	const newResponse = await fetch(newRequest)
	const redirectedResponse = await handleRedirect(
		schemaPath,
		newRequest,
		newResponse,
		fetch,
	)

	if (redirectedResponse) {
		return redirectedResponse
	}

	return isResponseFromCurrentRealm(newResponse)
		? newResponse
		: new Response(newResponse.body, newResponse)
}

export const remixRedirectHandler: Middleware = {
	async onResponse({ request, response, schemaPath, options }) {
		return handleRedirect(schemaPath, request, response, options.fetch)
	},
}

export const remixParseHandler: Middleware = {
	async onResponse({ response }) {
		if (!response.body) return

		const contentType = response.headers.get('content-type')

		if (contentType?.startsWith('text/remix-deferred;')) {
			const newBody = await parseRemixBody(response.body)
			return new Response(JSON.stringify(newBody), response)
		}
	},
}

export const requestRewriteHandler: Middleware = {
	async onRequest({ request, schemaPath, params }) {
		const url = new URL(request.url)

		let pathname = url.pathname

		// handle optional language path param at start of path - "/en/..." - defaults to region in which request is made
		if (schemaPath.startsWith('/{language}/') && pathname.match(/^\/\//)) {
			// language is blank (path name starts with "//")
			// replace "//"
			pathname = pathname.replace(/^\/\//, '/')
		}

		// handle optional search path param - ".../search/search%20term" only needed if search term is passed in
		if (
			schemaPath.endsWith('/search/{search}') &&
			pathname.match(/\/search\/$/)
		) {
			// search is blank
			// remove "/search/{search}"
			pathname = pathname.replace(/\/search\/$/, '')
		}

		if (
			schemaPath ===
			'/{language}/clips/search/{search}/category/{category}/storesPage/{storePage}/clipsPage/{page}/sortstudios/{studioSort}/sortclips/{clipSort}/sortcategories/{categorySort}/filters/{filters}'
		) {
			// no search, fix "//"
			if (pathname.match(/^\/clips\/search\/\//)) {
				pathname = pathname.replace(/^\/clips\/search\/\//, '/clips/search/')
			}
			// no filters
			if (pathname.match(/\/filters\/$/)) {
				// remove ".../filters/"
				pathname = pathname.replace(/\/filters\/$/, '')
			}
			// all default sorts - remove sorts substring
			if (
				pathname.match(
					/\/sortstudios\/bestmatch\/sortclips\/bestmatch\/sortcategories\/bestmatch$/,
				)
			) {
				pathname = pathname.replace(
					/\/sortstudios\/bestmatch\/sortclips\/bestmatch\/sortcategories\/bestmatch$/,
					'',
				)
			}
		}

		// no studio id provided so need to find it and parse ourselves
		if (
			schemaPath === '/{language}/studio/{studioId}/{clipId}/{clipSlug}' &&
			pathname.match(/\/studio\/\//)
		) {
			if (
				!params.path ||
				!('clipId' in params.path) ||
				typeof params.path.clipId !== 'number'
			) {
				return
			}
			const { studioId, clipSlug } = await getC4SClipUrlFromId(
				params.path.clipId,
			)

			if (clipSlug) {
				pathname = pathname.replace(/\/x$/, `/${clipSlug}`)
			}
			pathname = pathname.replace(/\/studio\/\//, `/studio/${studioId}/`)
		}

		// pathname was not changed, return to just continue with original request
		if (url.pathname === pathname) {
			return
		}

		// update pathname and return new request
		url.pathname = pathname
		// console.log('Rewriting', '\n', request.url, '\n', url.toString())
		return new Request(url.toString(), request)
	},
}
