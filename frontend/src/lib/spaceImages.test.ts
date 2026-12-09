import { expect, test } from 'vitest'
import { getSpaceCover, getSpaceGallery } from './spaceImages'

const space = { id: 1, name: 'Coworking Centro', amenities: [], cover_url: null, photos: [] }

test('chooses a stable illustrative cover shared by the card and detail', () => {
    const cover = getSpaceCover(space)
    expect(cover).toMatchObject({ illustrative: true, width: 960, height: 600 })
    expect(cover.alt).toMatch(/^Imagem ilustrativa:/)
    expect(getSpaceGallery({ ...space })).toEqual([cover])
    expect(getSpaceCover({ ...space, id: 2 }).src).not.toBe(cover.src)
})

test('picks illustrations that match known meeting and reading spaces', () => {
    expect(getSpaceCover({ ...space, amenities: ['meeting_rooms'] }).alt).toContain('sala de reunião')
    expect(getSpaceCover({ ...space, name: 'Biblioteca Municipal' }).alt).toContain('sala de leitura')
})

test('keeps actual photos ahead of illustrations, including a cover-only response', () => {
    const real = { ...space, cover_url: '/photos/7' }
    expect(getSpaceGallery(real)).toEqual([expect.objectContaining({ src: '/photos/7', illustrative: false })])

    const withPhotos = { ...space, photos: [{ id: 7, url: '/photos/7' }, { id: 8, url: '/photos/8' }] }
    expect(getSpaceCover(withPhotos)).toMatchObject({ src: '/photos/7', illustrative: false })
    expect(getSpaceGallery(withPhotos).map(({ src }) => src)).toEqual(['/photos/7', '/photos/8'])
})
