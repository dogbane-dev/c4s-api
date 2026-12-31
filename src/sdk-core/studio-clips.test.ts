import { describe, expect, it } from 'bun:test'
import { StudioClipSearchResponseSchema } from '../open-api/zod'
import {
	expectCurrentCopyrightYear,
	expectMatchesSchema,
	getMockClient,
} from '../utils/testing'
import { baseGetC4SStudioClips } from './studio-clips'

describe('studio clips', () => {
	it('fetches with all options provided - TRB', async () => {
		const mockClient = getMockClient()
		const result = await baseGetC4SStudioClips(
			{
				id: 254031,
				language: 'en',
				slug: 'tatti-roana',
				page: 1,
				sort: 'recommended',
				categoryId: 0,
			},
			mockClient,
		)

		const clipSearch = expectMatchesSchema(
			result,
			StudioClipSearchResponseSchema,
			'Studio clip search response',
		)

		const {
			clips,
			onSaleClips,
			followersCount,
			clipsCount,
			isCreatorOnline,
			classicWidgetExperimentActive,
			...staticDetails
		} = clipSearch

		expect(followersCount).toBeNumber()
		expect(clipsCount).toBeNumber()
		expect(clips).toBeArray()
		expect(onSaleClips).toBeArray()
		expect(isCreatorOnline).toBeBoolean()
		expect(classicWidgetExperimentActive).toBeBoolean()

		expect(staticDetails).toBeDefined()
		expectCurrentCopyrightYear(staticDetails.meta)
		expect(staticDetails).toMatchSnapshot()
		expect(mockClient.fetch).toHaveBeenCalledTimes(1)
	})

	it('fetches with all options provided - TT', async () => {
		const mockClient = getMockClient()
		const result = await baseGetC4SStudioClips(
			{
				id: 111172,
				language: 'en',
				slug: 'tied-tales',
				page: 1,
				sort: 'recommended',
				categoryId: 0,
			},
			mockClient,
		)

		const clipSearch = expectMatchesSchema(
			result,
			StudioClipSearchResponseSchema,
			'Studio clip search response',
		)

		const {
			clips,
			onSaleClips,
			followersCount,
			clipsCount,
			isCreatorOnline,
			classicWidgetExperimentActive,
			...staticDetails
		} = clipSearch

		expect(followersCount).toBeNumber()
		expect(clipsCount).toBeNumber()
		expect(clips).toBeArray()
		expect(onSaleClips).toBeArray()
		expect(isCreatorOnline).toBeBoolean()
		expect(classicWidgetExperimentActive).toBeBoolean()

		expect(staticDetails).toBeDefined()
		expectCurrentCopyrightYear(staticDetails.meta)
		expect(staticDetails).toMatchSnapshot()
		expect(mockClient.fetch).toHaveBeenCalledTimes(1)
	})

	it('fetches all options + specific category - TT', async () => {
		const mockClient = getMockClient()
		const result = await baseGetC4SStudioClips(
			{
				id: 111172,
				language: 'en',
				slug: 'tied-tales',
				page: 1,
				sort: 'recommended',
				categoryId: 4,
			},
			mockClient,
		)

		const clipSearch = expectMatchesSchema(
			result,
			StudioClipSearchResponseSchema,
			'Studio clip search response',
		)

		const {
			clips,
			onSaleClips,
			followersCount,
			clipsCount,
			isCreatorOnline,
			classicWidgetExperimentActive,
			...staticDetails
		} = clipSearch

		expect(followersCount).toBeNumber()
		expect(clipsCount).toBeNumber()
		expect(clips).toBeArray()
		expect(onSaleClips).toBeArray()
		expect(isCreatorOnline).toBeBoolean()
		expect(classicWidgetExperimentActive).toBeBoolean()

		expect(staticDetails).toBeDefined()
		expectCurrentCopyrightYear(staticDetails.meta)
		expect(staticDetails).toMatchSnapshot()
		expect(mockClient.fetch).toHaveBeenCalledTimes(1)
	})

	it('fetches only clips with all options provided', async () => {
		const mockClient = getMockClient()
		const result = await baseGetC4SStudioClips(
			{
				id: 254031,
				language: 'en',
				slug: 'tatti-roana',
				page: 1,
				sort: 'recommended',
				categoryId: 0,
				onlyClips: true,
			},
			mockClient,
		)

		const clipSearch = expectMatchesSchema(
			result,
			StudioClipSearchResponseSchema,
			'Studio clip search response',
		)

		const { clips, onSaleClips, ...otherDetails } = clipSearch

		expect(clips).toBeArray()
		expect(onSaleClips).toBeArray()

		// no other details should be returned because onlyClips is true
		expect(otherDetails).toBeEmptyObject()

		expect(mockClient.fetch).toHaveBeenCalledTimes(1)
	})

	it('fetches without slug provided - handles remix redirect', async () => {
		const mockClient = getMockClient()
		const result = await baseGetC4SStudioClips(
			{
				id: 254031,
				language: 'en',
				page: 1,
				sort: 'recommended',
				categoryId: 0,
			},
			mockClient,
		)

		const clipSearch = expectMatchesSchema(
			result,
			StudioClipSearchResponseSchema,
			'Studio clip search response',
		)

		const {
			clips,
			onSaleClips,
			followersCount,
			clipsCount,
			classicWidgetExperimentActive,
			...staticDetails
		} = clipSearch

		expect(followersCount).toBeNumber()
		expect(clipsCount).toBeNumber()
		expect(clips).toBeArray()
		expect(onSaleClips).toBeArray()
		expect(classicWidgetExperimentActive).toBeBoolean()

		expect(staticDetails).toBeDefined()
		expectCurrentCopyrightYear(staticDetails.meta)
		expect(staticDetails).toMatchSnapshot()
		expect(mockClient.fetch).toHaveBeenCalledTimes(2)
	})

	it('fetches with all options provided and search term', async () => {
		const SEARCH = 'ball gag'

		const mockClient = getMockClient()
		const result = await baseGetC4SStudioClips(
			{
				id: 254031,
				language: 'en',
				slug: 'tatti-roana',
				page: 1,
				sort: 'recommended',
				categoryId: 0,
				search: SEARCH,
			},
			mockClient,
		)

		const clipSearch = expectMatchesSchema(
			result,
			StudioClipSearchResponseSchema,
			'Studio clip search response',
		)

		const {
			clips,
			onSaleClips,
			followersCount,
			clipsCount,
			keyword,
			classicWidgetExperimentActive,
			...staticDetails
		} = clipSearch

		expect(keyword).toBe(SEARCH)

		expect(followersCount).toBeNumber()
		expect(clipsCount).toBeNumber()
		expect(clips).toBeArray()
		expect(onSaleClips).toBeArray()
		expect(classicWidgetExperimentActive).toBeBoolean()

		expect(staticDetails).toBeDefined()

		expect(mockClient.fetch).toHaveBeenCalledTimes(1)
	})

	it('keeps search term when slug is not provided', async () => {
		const mockClient = getMockClient()
		const result = await baseGetC4SStudioClips(
			{ id: 254031, language: 'en', search: 'ball gag' },
			mockClient,
		)

		const { keyword } = expectMatchesSchema(
			result,
			StudioClipSearchResponseSchema,
			'Studio clip search response',
		)

		expect(keyword).toBe('ball gag')
		expect(mockClient.fetch).toHaveBeenCalledTimes(2)
	})
})
