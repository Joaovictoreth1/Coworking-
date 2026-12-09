import glassOffice from '../assets/workspaces/glass-office.webp'
import hero from '../assets/workspaces/hero.webp'
import meetingRoom from '../assets/workspaces/meeting-room.webp'
import openOffice from '../assets/workspaces/open-office.webp'
import readingRoom from '../assets/workspaces/reading-room.webp'
import sharedDesks from '../assets/workspaces/shared-desks.webp'
import studioDesks from '../assets/workspaces/studio-desks.webp'
import teamTable from '../assets/workspaces/team-table.webp'
import type { CatalogPhoto, Space } from './spaces'

const imageSize = { width: 960, height: 600 }
const largeImageSize = { width: 1440, height: 900 }

export interface SpaceImage {
    src: string
    alt: string
    width: number
    height: number
    illustrative: boolean
    credit?: CatalogPhoto
}

type SpaceWithImages = Pick<Space, 'id' | 'name' | 'amenities' | 'cover_url' | 'photos' | 'catalog_details'>

const catalogImages = import.meta.glob<string>('../assets/workspaces/catalog/*.webp', { eager: true, import: 'default', query: '?url' })

function catalogImage(space: SpaceWithImages): SpaceImage | undefined {
    const credit = space.catalog_details?.photo
    if (!credit) return
    const src = catalogImages[`../assets/workspaces/catalog/${credit.file}`]
    if (!src) return
    return {
        src, width: 600, height: 375, credit,
        alt: credit.illustrative ? `Imagem ilustrativa: ${credit.alt}` : credit.alt,
        illustrative: credit.illustrative,
    }
}

function illustration(src: string, subject: string, size = imageSize): SpaceImage {
    return { src, alt: `Imagem ilustrativa: ${subject}`, ...size, illustrative: true }
}

export const catalogHeroImage = {
    ...illustration(hero, 'ambiente de trabalho com mesas compartilhadas e janelas amplas'),
    width: 1280,
    height: 720,
}

const sharedSpaces = [
    illustration(studioDesks, 'estação de trabalho em frente a janelas amplas', largeImageSize),
    illustration(openOffice, 'escritório aberto com mesas claras e divisórias de vidro'),
    illustration(sharedDesks, 'escritório compartilhado com fileiras de mesas'),
    illustration(glassOffice, 'salas de coworking com divisórias de vidro', largeImageSize),
]
const meetingSpaces = [
    illustration(meetingRoom, 'sala de reunião com mesa de madeira'),
    illustration(teamTable, 'sala de reunião com mesa comprida e vista panorâmica', largeImageSize),
]
const readingSpace = illustration(readingRoom, 'sala de leitura com cadeiras e estantes de livros')

export function getSpaceIllustration(space: SpaceWithImages): SpaceImage {
    if (/biblioteca|sala de (leitura|estudos)/i.test(space.name)) return readingSpace
    const options = space.amenities.includes('meeting_rooms') || /sala de reuni[aã]o/i.test(space.name)
        ? meetingSpaces : sharedSpaces
    return options[space.id % options.length]
}

function photo(src: string, alt: string): SpaceImage {
    return { src, alt, ...imageSize, illustrative: false }
}

export function getSpaceCover(space: SpaceWithImages): SpaceImage {
    const src = space.cover_url || space.photos[0]?.url
    return src ? photo(src, `Foto de ${space.name}`) : catalogImage(space) ?? getSpaceIllustration(space)
}

export function getSpaceGallery(space: SpaceWithImages): SpaceImage[] {
    if (!space.photos.length) return [getSpaceCover(space)]
    return space.photos.map(({ url }, index) => photo(url, `${space.name} — foto ${index + 1}`))
}
