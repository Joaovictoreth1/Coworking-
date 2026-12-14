import { useState } from 'react'
import './workspace-room.css'

const perspectives = [
    { label: 'Entrada', className: 'room-entry' },
    { label: 'Mesa', className: 'room-desk' },
] as const

export default function WorkspaceRoom() {
    const [angle, setAngle] = useState(0)
    return (
        <figure className="workspace-room">
            <div className="room-perspective" aria-hidden="true">
                <div className={`room-floor ${perspectives[angle].className}`}>
                    <div className="room-wall room-wall-back" />
                    <div className="room-wall room-wall-side" />
                    <div className="room-table">
                        <div className="room-table-top"><span /><span /></div>
                        <i /><i /><i /><i />
                    </div>
                    <div className="room-seat room-seat-a" />
                    <div className="room-seat room-seat-b" />
                    <div className="room-seat room-seat-c" />
                    <div className="room-seat room-seat-d" />
                </div>
            </div>
            <figcaption>Sala ilustrativa com mesa e assentos. Não representa um local do catálogo.</figcaption>
            <div className="room-angles" role="group" aria-label="Ângulos da sala">
                {perspectives.map(({ label }, index) => (
                    <button type="button" key={label} aria-pressed={index === angle} onClick={() => setAngle(index)}>{label}</button>
                ))}
            </div>
        </figure>
    )
}
