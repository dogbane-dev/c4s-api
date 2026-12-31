import { describe, expect, it } from 'bun:test'
import { CategoryInfoResponseSchema } from '../open-api/zod'
import {
	expectCurrentCopyrightYear,
	expectMatchesSchema,
	getMockClient,
} from '../utils/testing'
import { baseGetC4SCategoryDetails } from './category-details'

describe('category details', () => {
	it('fetches', async () => {
		const mockClient = getMockClient()
		const result = await baseGetC4SCategoryDetails(
			{
				language: 'en',
				id: 4,
			},
			mockClient,
		)

		const category = expectMatchesSchema(
			result,
			CategoryInfoResponseSchema,
			'Category info response',
		)
		expect(category).toBeDefined()

		const {
			newStores,
			topClips,
			topStores,
			trendingRetroClips,
			recentlyAddedCategoryClips,
			recentlyAddedRelatedClips,
			relatedCategories,
			totals,
			...staticDetails
		} = category

		expect(newStores).toBeArray()
		expect(topClips).toBeArray()
		expect(topStores).toBeArray()
		expect(trendingRetroClips).toBeArray()
		expect(recentlyAddedCategoryClips).toBeArray()
		expect(recentlyAddedRelatedClips).toBeArray()
		expect(relatedCategories).toBeArray()
		expect(totals.clips).toBeNumber()
		expect(totals.stores).toBeNumber()

		// meta description embeds the live clip count
		if (staticDetails.meta.description) {
			staticDetails.meta.description = staticDetails.meta.description.replace(
				/[\d,]+ premium/,
				'<count> premium',
			)
		}

		expectCurrentCopyrightYear(staticDetails.meta)
		expect(staticDetails).toMatchSnapshot()
		expect(mockClient.fetch).toHaveBeenCalledTimes(1)
	})
})
