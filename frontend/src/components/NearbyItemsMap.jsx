
import {
    MapContainer,
    TileLayer,
    Marker,
    Popup
} from "react-leaflet";

import L from "leaflet";
import { Link } from "react-router-dom";

// Fix default Leaflet marker icons
delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
    iconRetinaUrl:
        "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
    iconUrl:
        "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
    shadowUrl:
        "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png"
});

function NearbyItemsMap({ location, items = [] }) {
    if (!location) {
        return null;
    }

    const center = [
        Number(location.latitude),
        Number(location.longitude)
    ];

    if (!center.every(Number.isFinite)) {
        return null;
    }

    const validItems = items.filter((item) => {
        const latitude = Number(item.latitude);
        const longitude = Number(item.longitude);

        return (
            Number.isFinite(latitude) &&
            Number.isFinite(longitude) &&
            latitude >= -90 &&
            latitude <= 90 &&
            longitude >= -180 &&
            longitude <= 180
        );
    });

    return (
        <section className="nearby-map-section">
            <div className="nearby-map-heading">
                <div>
                    <span className="eyebrow">LOCATION DISCOVERY</span>
                    <h2>Nearby Reports Map</h2>
                    <p>
                        Explore lost and found reports around your selected location.
                    </p>
                </div>

                <span className="nearby-map-count">
                    {validItems.length} Reports
                </span>
            </div>

            <MapContainer
                center={center}
                zoom={13}
                scrollWheelZoom={true}
                className="nearby-items-map"
            >
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                {/* Selected search location */}
                <Marker position={center}>
                    <Popup>
                        <strong>Your searched location</strong>
                        <br />
                        {location.name}
                    </Popup>
                </Marker>

                {/* Nearby lost and found reports */}
                {validItems.map((item) => (
                    <Marker
                        key={item._id}
                        position={[
                            Number(item.latitude),
                            Number(item.longitude)
                        ]}
                    >
                        <Popup>
                            <div className="nearby-map-popup">
                                <strong>{item.itemName}</strong>

                                <p>
                                    Category: {item.category}
                                </p>

                                <p>
                                    Status: {item.status}
                                </p>

                                {Number.isFinite(Number(item.distance)) && (
                                    <p>
                                        Distance: {Number(item.distance).toFixed(2)} km
                                    </p>
                                )}

                                <Link to={`/item/${item._id}`}>
                                    View Item Details
                                </Link>
                            </div>
                        </Popup>
                    </Marker>
                ))}
            </MapContainer>

            {validItems.length === 0 && (
                <p className="nearby-map-empty">
                    No nearby reports with map coordinates were found.
                </p>
            )}
        </section>
    );
}

export default NearbyItemsMap;
