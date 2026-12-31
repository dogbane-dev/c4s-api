import { describe, expect, it } from 'bun:test'
import { C4SStudioNotFoundError } from '../client/utils'
import { SingleStudioResponseSchema } from '../open-api/zod'
import {
	expectCurrentCopyrightYear,
	expectMatchesSchema,
	getMockC4SMethodClient,
	getMockClient,
} from '../utils/testing'
import { baseGetC4SStudio, baseGetC4SStudioByUrl } from './single-studio'

describe('single studio', () => {
	it('fetches by URL', async () => {
		const mockClient = getMockC4SMethodClient()

		await baseGetC4SStudioByUrl(
			'https://www.clips4sale.com/studio/28730/rf-studio-production',
			mockClient,
		)

		expect(mockClient.GET).toHaveBeenCalledTimes(1)
	})

	it('fetches with slug provided - TRB', async () => {
		const mockClient = getMockClient()
		const result = await baseGetC4SStudio(
			{
				id: 254031,
				language: 'en',
				slug: 'tatti-roana',
			},
			mockClient,
		)

		const studio = expectMatchesSchema(
			result,
			SingleStudioResponseSchema,
			'Studio response',
		)

		const {
			followersCount,
			clipsCount,
			clips,
			onSaleClips,
			isCreatorOnline,
			classicWidgetExperimentActive,
			...staticDetails
		} = studio

		expect(clips).toBeArray()
		expect(onSaleClips).toBeArray()
		expect(followersCount).toBeNumber()
		expect(clipsCount).toBeNumber()
		expect(isCreatorOnline).toBeBoolean()
		expect(classicWidgetExperimentActive).toBeBoolean()

		expect(staticDetails).toBeDefined()
		expectCurrentCopyrightYear(staticDetails.meta)
		expect(staticDetails).toMatchSnapshot()
		expect(mockClient.fetch).toHaveBeenCalledTimes(1)
	})

	it('fetches with slug provided - TT', async () => {
		const mockClient = getMockClient()
		const result = await baseGetC4SStudio(
			{
				id: 111172,
				language: 'en',
				slug: 'tied-tales',
			},
			mockClient,
		)

		const studio = expectMatchesSchema(
			result,
			SingleStudioResponseSchema,
			'Studio response',
		)

		const {
			followersCount,
			clipsCount,
			clips,
			onSaleClips,
			otherStudios,
			isCreatorOnline,
			classicWidgetExperimentActive,
			...staticDetails
		} = studio

		expect(clips).toBeArray()
		expect(onSaleClips).toBeArray()
		expect(followersCount).toBeNumber()
		expect(clipsCount).toBeNumber()
		expect(otherStudios === undefined || Array.isArray(otherStudios)).toBe(true)
		expect(isCreatorOnline).toBeBoolean()
		expect(classicWidgetExperimentActive).toBeBoolean()

		expect(staticDetails).toBeDefined()
		expectCurrentCopyrightYear(staticDetails.meta)
		expect(staticDetails).toMatchSnapshot()
		expect(mockClient.fetch).toHaveBeenCalledTimes(1)
	})

	it('fetches without slug provided - handles remix redirect', async () => {
		const mockClient = getMockClient()
		const result = await baseGetC4SStudio(
			{
				id: 254031,
				language: 'en',
			},
			mockClient,
		)
		const studio = expectMatchesSchema(
			result,
			SingleStudioResponseSchema,
			'Studio response',
		)

		const {
			followersCount,
			clipsCount,
			clips,
			onSaleClips,
			otherStudios,
			isCreatorOnline,
			classicWidgetExperimentActive,
			...staticDetails
		} = studio

		expect(clips).toBeArray()
		expect(onSaleClips).toBeArray()
		expect(followersCount).toBeNumber()
		expect(clipsCount).toBeNumber()
		expect(otherStudios === undefined || Array.isArray(otherStudios)).toBe(true)
		expect(isCreatorOnline).toBeBoolean()
		expect(classicWidgetExperimentActive).toBeBoolean()

		expect(staticDetails).toBeDefined()
		expectCurrentCopyrightYear(staticDetails.meta)
		expect(staticDetails).toMatchSnapshot()
		expect(mockClient.fetch).toHaveBeenCalledTimes(2)
	})

	it('throws error if studio is not found', async () => {
		const mockClient = getMockClient()
		await expect(
			baseGetC4SStudio(
				{
					id: 1, // not right / real
					slug: 'tatti-roana',
					language: 'en',
				},
				mockClient,
			),
		).rejects.toThrowError(C4SStudioNotFoundError)
		expect(mockClient.fetch).toHaveBeenCalledTimes(1)
	})

	it('throws error if studio no longer exists', async () => {
		const mockClient = getMockClient()
		await expect(
			baseGetC4SStudio(
				// studio was removed as far as I can tell
				{
					id: 401417,
					slug: 'orangeboys-bondage-studio',
					language: 'en',
				},
				mockClient,
			),
		).rejects.toThrowError(C4SStudioNotFoundError)
		expect(mockClient.fetch).toHaveBeenCalledTimes(1)
	})
})
