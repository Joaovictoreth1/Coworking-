import hero from '../assets/workspaces/hero.webp'
import type { CatalogPhoto, Space } from './spaces'

const imageSize = { width: 960, height: 600 }
const largeImageSize = { width: 1440, height: 900 }

export interface SpaceImage {
    src: string
    srcSet?: string
    alt: string
    width: number
    height: number
    illustrative: boolean
    credit?: CatalogPhoto
}

type SpaceWithImages = Pick<Space, 'id' | 'name' | 'amenities' | 'cover_url' | 'photos' | 'catalog_details'>

const catalogImages = import.meta.glob<string>('../assets/workspaces/catalog/*.webp', { eager: true, import: 'default', query: '?url' })
const illustrations = import.meta.glob<string>('../assets/workspaces/*.webp', { eager: true, import: 'default', query: '?url' })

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

function illustration(file: string, subject: string, size = imageSize): SpaceImage {
    const src = illustrations[`../assets/workspaces/${file}.webp`]
    const small = illustrations[`../assets/workspaces/${file}-600.webp`]
    return { src, srcSet: `${small} 600w, ${src} ${size.width}w`, alt: `Imagem ilustrativa: ${subject}`, ...size, illustrative: true }
}

export const catalogHeroImage = {
    src: hero,
    alt: 'Imagem ilustrativa: ambiente de trabalho com mesas compartilhadas e janelas amplas',
    illustrative: true,
    width: 1280,
    height: 720,
}

const sharedSpaces = [
    illustration('studio-desks', 'estação de trabalho em frente a janelas amplas', largeImageSize),
    illustration('open-office', 'escritório aberto com mesas claras e divisórias de vidro'),
    illustration('shared-desks', 'escritório compartilhado com fileiras de mesas'),
    illustration('glass-office', 'salas de coworking com divisórias de vidro', largeImageSize),
]
const meetingSpaces = [
    illustration('meeting-room', 'sala de reunião com mesa de madeira'),
    illustration('team-table', 'sala de reunião com mesa comprida e vista panorâmica', largeImageSize),
]
const readingSpace = illustration('reading-room', 'sala de leitura com cadeiras e estantes de livros')
const eventSpace = illustration('auditorium', 'auditório com fileiras de cadeiras e palco', largeImageSize)
const recordingSpace = illustration('recording-studio', 'estúdio de gravação com equipamento de áudio', largeImageSize)
const privateSpaces = [sharedSpaces[0], sharedSpaces[3]]
const deskSpaces = [sharedSpaces[0], sharedSpaces[2]]

export function getSpaceIllustration(space: SpaceWithImages): SpaceImage {
    const category = [space.name, ...(space.catalog_details?.types ?? [])].join(' ')
    if (/biblioteca|sala de (leitura|estudos)/i.test(category)) return readingSpace
    if (/audit[oó]rio|eventos/i.test(category)) return eventSpace
    if (/podcast|grava[cç][aã]o|[aá]udio/i.test(category)) return recordingSpace
    let options = sharedSpaces
    if (/privativ[oa]|private office/i.test(category)) options = privateSpaces
    else if (/hot desk|mesa compartilhada|esta[cç][aã]o de trabalho/i.test(category)) options = deskSpaces
    else if (/reuni[aã]o|treinamento|workshop/i.test(category) || space.amenities.includes('meeting_rooms')) options = meetingSpaces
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
