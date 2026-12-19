import { useState, type ImgHTMLAttributes } from 'react'
import type { SpaceImage } from '../lib/spaceImages'

type Props = Pick<ImgHTMLAttributes<HTMLImageElement>, 'className' | 'loading' | 'onError' | 'sizes'> & {
    image: SpaceImage
    decorative?: boolean
}

export default function WorkspaceImage({ image, decorative, className, loading, onError, sizes }: Props) {
    const [loadedSrc, setLoadedSrc] = useState<string>()
    const loaded = loadedSrc === image.src
    return (
        <>
            {!loaded && <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-slate-200/80 motion-safe:animate-pulse" />}
            <img
                src={image.src}
                srcSet={image.srcSet}
                sizes={image.srcSet ? sizes : undefined}
                alt={decorative ? '' : image.alt}
                width={image.width}
                height={image.height}
                loading={loading}
                decoding="async"
                onLoad={() => setLoadedSrc(image.src)}
                onError={onError}
                data-loaded={loaded}
                className={`${className ?? ''} ${loaded ? 'opacity-100' : 'opacity-0'}`}
            />
        </>
    )
}
