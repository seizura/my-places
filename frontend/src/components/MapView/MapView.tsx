import { Map, Placemark, YMaps } from '@pbe/react-yandex-maps'
import type { Pin } from '../../types'

type MapViewProps = {
    pins: Pin[]
    selectedId: number | null
    onSelectPin: (id: number) => void
    onMapClick: (coords: [number, number]) => void
}

export default function MapView({
    pins,
    selectedId,
    onSelectPin,
    onMapClick,
}: MapViewProps) {
    return (
        <div className="map">
            <YMaps>
                <Map
                    defaultState={{ center: [58.5, 48], zoom: 5 }}
                    width="100%"
                    height="100%"
                    onClick={(event: any) =>
                        onMapClick(event.get('coords') as [number, number])
                    }
                >
                    {pins.map((pin) => (
                        <Placemark
                            key={pin.id}
                            geometry={pin.coordinates}
                            options={{
                                preset: 'islands#dotIcon',
                                iconColor: pin.id === selectedId ? '#222222' : '#EE82EE',
                            }}
                            properties={{
                                hintContent: pin.title,
                                balloonContent: pin.description,
                            }}
                            onClick={() => onSelectPin(pin.id)}
                        />
                    ))}
                </Map>
            </YMaps>
        </div>
    )
}