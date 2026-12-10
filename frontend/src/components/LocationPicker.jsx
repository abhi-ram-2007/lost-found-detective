
import { useEffect, useState } from "react";
import {
    MapContainer,
    TileLayer,
    Marker,
    useMap,
    useMapEvents
} from "react-leaflet";
import L from "leaflet";

// Fix default Leaflet marker icons in React
delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
    iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
    iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
    shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png"
});

const DEFAULT_CENTER = [20.5937, 78.9629];

function MapUpdater({ position }) {
    const map = useMap();

    useEffect(() => {
        if (position) {
            map.flyTo(position, 15);
        }
    }, [map, position]);

    return null;
}

function MapClickHandler({ onSelect }) {
    useMapEvents({
        click(event) {
            onSelect(event.latlng.lat, event.latlng.lng);
        }
    });

    return null;
}

function LocationPicker({ onChange, initialLocation = null }) {
    const initialLatitude = Number(initialLocation?.latitude);
    const initialLongitude = Number(initialLocation?.longitude);

    const hasInitialCoordinates =
        initialLocation?.latitude !== null &&
        initialLocation?.latitude !== undefined &&
        initialLocation?.latitude !== "" &&
        initialLocation?.longitude !== null &&
        initialLocation?.longitude !== undefined &&
        initialLocation?.longitude !== "" &&
        Number.isFinite(initialLatitude) &&
        Number.isFinite(initialLongitude) &&
        initialLatitude >= -90 &&
        initialLatitude <= 90 &&
        initialLongitude >= -180 &&
        initialLongitude <= 180;

    const [search, setSearch] = useState("");
    const [position, setPosition] = useState(
        hasInitialCoordinates
            ? [initialLatitude, initialLongitude]
            : null
    );
    const [address, setAddress] = useState(
        initialLocation?.location || ""
    );
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const updateLocation = async (lat, lng, existingAddress = "") => {
        setPosition([lat, lng]);
        setError("");

        let selectedAddress = existingAddress;

        if (!selectedAddress) {
            try {
                const response = await fetch(
                    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`
                );

                if (!response.ok) {
                    throw new Error("Address lookup failed");
                }

                const data = await response.json();
                selectedAddress = data.display_name || "";
            } catch {
                selectedAddress = "";
            }
        }

        if (!selectedAddress) {
            selectedAddress = `Coordinates: ${lat.toFixed(6)}, ${lng.toFixed(6)}`;
        }

        setAddress(selectedAddress);

        onChange({
            location: selectedAddress,
            latitude: lat,
            longitude: lng
        });
    };

    const searchLocation = async (event) => {
        event.preventDefault();

        if (!search.trim()) {
            setError("Please enter a location to search.");
            return;
        }

        setLoading(true);
        setError("");

        try {
            const response = await fetch(
                `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(search)}`
            );

            if (!response.ok) {
                throw new Error("Location search failed");
            }

            const results = await response.json();

            if (!results.length) {
                setError("Location not found. Try another search.");
                return;
            }

            const result = results[0];

            await updateLocation(
                Number(result.lat),
                Number(result.lon),
                result.display_name
            );
        } catch {
            setError("Unable to search right now. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const handleMapSelection = (lat, lng) => {
        updateLocation(lat, lng);
    };

    return (
        <div className="location-picker">
            <form
                className="location-search-form"
                onSubmit={searchLocation}
            >
                <input
                    type="text"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search city, address or landmark..."
                />

                <button type="submit" disabled={loading}>
                    {loading ? "Searching..." : "Search"}
                </button>
            </form>

            {error && (
                <p className="location-error">{error}</p>
            )}

            <p className="location-hint">
                Search for a place or click anywhere on the map
                to select your location. You can also drag the marker.
            </p>

            <MapContainer
                center={position || DEFAULT_CENTER}
                zoom={position ? 15 : 5}
                scrollWheelZoom={true}
                className="location-map"
            >
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                <MapUpdater position={position} />

                <MapClickHandler onSelect={handleMapSelection} />

                {position && (
                    <Marker
                        position={position}
                        draggable={true}
                        eventHandlers={{
                            dragend: (event) => {
                                const coordinates = event.target.getLatLng();

                                updateLocation(
                                    coordinates.lat,
                                    coordinates.lng
                                );
                            }
                        }}
                    />
                )}
            </MapContainer>

            {(position || address) && (
                <div className="selected-location">
                    <strong>Selected Location</strong>
                    <p>{address || "Select a point on the map."}</p>

                    {position && (
                        <small>
                            Latitude: {position[0].toFixed(6)} |
                            Longitude: {position[1].toFixed(6)}
                        </small>
                    )}

                    {!position && (
                        <small>
                            This older report has no saved map coordinates.
                            Select a point on the map to add them.
                        </small>
                    )}
                </div>
            )}
        </div>
    );
}

export default LocationPicker;
