import hero from '../assets/workspaces/hero.webp'
import meetingRoom from '../assets/workspaces/meeting-room.webp'
import openOffice from '../assets/workspaces/open-office.webp'
import readingRoom from '../assets/workspaces/reading-room.webp'
import sharedDesks from '../assets/workspaces/shared-desks.webp'
import type { Space } from './spaces'

const imageSize = { width: 960, height: 600 }

export interface SpaceImage {
    src: string
    alt: string
    width: number
    height: number
    illustrative: boolean
}

type SpaceWithImages = Pick<Space, 'id' | 'name' | 'amenities' | 'cover_url' | 'photos'>

function illustration(src: string, subject: string): SpaceImage {
    return { src, alt: `Imagem ilustrativa: ${subject}`, ...imageSize, illustrative: true }
}

export const catalogHeroImage = {
    ...illustration(hero, 'ambiente de trabalho com mesas compartilhadas e janelas amplas'),
    width: 1280,
    height: 720,
}

const sharedSpaces = [
    illustration(sharedDesks, 'escritório compartilhado com fileiras de mesas'),
    illustration(openOffice, 'escritório aberto com mesas claras e divisórias de vidro'),
]
const meetingSpace = illustration(meetingRoom, 'sala de reunião com mesa de madeira')
const readingSpace = illustration(readingRoom, 'sala de leitura com cadeiras e estantes de livros')

function getIllustration(space: SpaceWithImages): SpaceImage {
    if (/biblioteca|sala de (leitura|estudos)/i.test(space.name)) return readingSpace
    if (space.amenities.includes('meeting_rooms')) return meetingSpace
    return sharedSpaces[space.id % sharedSpaces.length]
}

function photo(src: string, alt: string): SpaceImage {
    return { src, alt, ...imageSize, illustrative: false }
}

export function getSpaceCover(space: SpaceWithImages): SpaceImage {
    const src = space.cover_url || space.photos[0]?.url
    return src ? photo(src, `Foto de ${space.name}`) : getIllustration(space)
}

export function getSpaceGallery(space: SpaceWithImages): SpaceImage[] {
    if (!space.photos.length) return [getSpaceCover(space)]
    return space.photos.map(({ url }, index) => photo(url, `${space.name} — foto ${index + 1}`))
}
