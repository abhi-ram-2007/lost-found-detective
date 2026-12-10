
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api, API_BASE_URL } from "../services/api";
import NearbyItemsMap from "../components/NearbyItemsMap";

// Calculate distance between two geographical coordinates
function calculateDistance(lat1, lon1, lat2, lon2) {
    const earthRadius = 6371;

    const toRadians = (degrees) => degrees * (Math.PI / 180);

    const dLat = toRadians(lat2 - lat1);
    const dLon = toRadians(lon2 - lon1);

    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRadians(lat1)) *
        Math.cos(toRadians(lat2)) *
        Math.sin(dLon / 2) ** 2;

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return earthRadius * c;
}

function FindItems() {
    const { token } = useAuth();

    const [items, setItems] = useState([]);
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("All");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Nearby search states
    const [locationSearch, setLocationSearch] = useState("");
    const [selectedLocation, setSelectedLocation] = useState(null);
    const [radius, setRadius] = useState("10");
    const [locationLoading, setLocationLoading] = useState(false);
    const [locationError, setLocationError] = useState("");

    // AI matching states
    const [selectedImage, setSelectedImage] = useState(null);
    const [preview, setPreview] = useState("");
    const [aiMatches, setAiMatches] = useState([]);
    const [aiLoading, setAiLoading] = useState(false);
    const [aiError, setAiError] = useState("");
    const [aiMessage, setAiMessage] = useState("");

    useEffect(() => {
        const fetchItems = async () => {
            try {
                const response = await api.getLostItems(token);
                setItems(response.items || []);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchItems();
    }, [token]);

    useEffect(() => {
        return () => {
            if (preview) {
                URL.revokeObjectURL(preview);
            }
        };
    }, [preview]);

    // Search for a city, area or landmark
    const handleLocationSearch = async (event) => {
        event.preventDefault();

        if (!locationSearch.trim()) {
            setLocationError("Please enter a location.");
            return;
        }

        setLocationLoading(true);
        setLocationError("");

        try {
            const response = await fetch(
                `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(locationSearch)}`
            );

            if (!response.ok) {
                throw new Error("Location search failed.");
            }

            const results = await response.json();

            if (!results.length) {
                setLocationError("Location not found. Try another search.");
                return;
            }

            const result = results[0];

            setSelectedLocation({
                name: result.display_name,
                latitude: Number(result.lat),
                longitude: Number(result.lon)
            });
        } catch {
            setLocationError(
                "Unable to search for this location. Please try again."
            );
        } finally {
            setLocationLoading(false);
        }
    };

    const clearNearbySearch = () => {
        setSelectedLocation(null);
        setLocationSearch("");
        setLocationError("");
    };

    const handleImageChange = (event) => {
        const file = event.target.files?.[0];

        setAiMatches([]);
        setAiError("");
        setAiMessage("");

        if (!file) {
            setSelectedImage(null);
            setPreview("");
            return;
        }

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {
            setAiError("Please select a JPG, PNG or WEBP image.");
            event.target.value = "";
            setSelectedImage(null);
            setPreview("");
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setAiError("Image size must not exceed 5 MB.");
            event.target.value = "";
            setSelectedImage(null);
            setPreview("");
            return;
        }

        setSelectedImage(file);
        setPreview(URL.createObjectURL(file));
    };

    const handleAiSearch = async () => {
        if (!selectedImage) {
            setAiError("Please upload an image first.");
            return;
        }

        setAiLoading(true);
        setAiError("");
        setAiMessage("");
        setAiMatches([]);

        try {
            const formData = new FormData();
            formData.append("image", selectedImage);

            const response = await api.findSimilarItems(
                formData,
                token
            );

            setAiMatches(response.matches || []);
            setAiMessage(response.message);
        } catch (err) {
            setAiError(err.message);
        } finally {
            setAiLoading(false);
        }
    };

    // Apply text, category and nearby filters
    const filteredItems = useMemo(() => {
        return items
            .map((item) => {
                if (!selectedLocation) {
                    return {
                        ...item,
                        distance: null
                    };
                }

                const lat = Number(item.latitude);
                const lng = Number(item.longitude);

                const hasCoordinates =
                    item.latitude !== null &&
                    item.latitude !== undefined &&
                    item.latitude !== "" &&
                    item.longitude !== null &&
                    item.longitude !== undefined &&
                    item.longitude !== "" &&
                    Number.isFinite(lat) &&
                    Number.isFinite(lng) &&
                    lat >= -90 &&
                    lat <= 90 &&
                    lng >= -180 &&
                    lng <= 180;

                if (!hasCoordinates) {
                    return {
                        ...item,
                        distance: null
                    };
                }

                const distance = calculateDistance(
                    selectedLocation.latitude,
                    selectedLocation.longitude,
                    lat,
                    lng
                );

                return {
                    ...item,
                    distance
                };
            })
            .filter((item) => {
                const matchesSearch =
                    item.itemName.toLowerCase().includes(search.toLowerCase()) ||
                    item.description.toLowerCase().includes(search.toLowerCase()) ||
                    item.location.toLowerCase().includes(search.toLowerCase());

                const matchesCategory =
                    category === "All" || item.category === category;

                const matchesDistance =
                    !selectedLocation ||
                    (
                        item.distance !== null &&
                        item.distance <= Number(radius)
                    );

                return matchesSearch && matchesCategory && matchesDistance;
            })
            .sort((a, b) => {
                if (selectedLocation) {
                    return a.distance - b.distance;
                }

                return 0;
            });
    }, [items, search, category, selectedLocation, radius]);

    return (
        <main className="find-page">
            <header className="find-header">
                <div>
                    <p className="eyebrow">LOST & FOUND DETECTIVE</p>
                    <h1>Find Lost Items</h1>
                    <p className="subtitle">
                        Browse reports or use AI image matching to find similar items.
                    </p>
                </div>

                <Link to="/dashboard" className="back-link">
                    ← Dashboard
                </Link>
            </header>

            {/* AI Image Matching */}
            <section className="ai-search-section">
                <div className="ai-search-heading">
                    <span className="eyebrow">AI POWERED SEARCH</span>
                    <h2>Find Similar Items with a Photo</h2>
                    <p>
                        Upload a photo of an item you found.
                        Our AI will compare it with existing lost-item reports.
                    </p>
                </div>

                <div className="ai-upload-area">
                    {preview ? (
                        <img
                            src={preview}
                            alt="Selected item"
                            className="ai-image-preview"
                        />
                    ) : (
                        <div className="ai-upload-placeholder">
                            <span>📷</span>
                            <p>Upload an item photo</p>
                            <small>JPG, PNG or WEBP · Maximum 5 MB</small>
                        </div>
                    )}

                    <label className="primary-button ai-upload-button">
                        Choose Image
                        <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={handleImageChange}
                            hidden
                        />
                    </label>

                    {selectedImage && (
                        <p className="ai-file-name">
                            {selectedImage.name}
                        </p>
                    )}

                    <button
                        type="button"
                        className="primary-button ai-search-button"
                        onClick={handleAiSearch}
                        disabled={!selectedImage || aiLoading}
                    >
                        {aiLoading
                            ? "Analyzing Image..."
                            : "Find Matching Items"}
                    </button>
                </div>

                {aiError && (
                    <div className="error-message">{aiError}</div>
                )}

                {aiLoading && (
                    <p className="ai-loading-message">
                        AI is analyzing your image. This may take a moment.
                    </p>
                )}

                {!aiLoading && aiMessage && (
                    <div className="ai-results-section">
                        <h3>AI Matching Results</h3>
                        <p>{aiMessage}</p>

                        {aiMatches.length === 0 ? (
                            <div className="empty-state">
                                <h2>No similar items found</h2>
                                <p>
                                    Try another image or browse the reports below.
                                </p>
                            </div>
                        ) : (
                            <div className="find-grid">
                                {aiMatches.map((item) => (
                                    <article className="find-card" key={item._id}>
                                        {item.image ? (
                                            <img
                                                src={`${API_BASE_URL}${item.image}`}
                                                alt={item.itemName}
                                                className="find-image"
                                            />
                                        ) : (
                                            <div className="find-image-placeholder">
                                                📦
                                                <span>No photo available</span>
                                            </div>
                                        )}

                                        <div className="find-card-content">
                                            <span className="report-category">
                                                {item.category}
                                            </span>

                                            <h2>{item.itemName}</h2>
                                            <p>{item.description}</p>

                                            <div
                                                className={`ai-similarity ${
                                                    item.similarity >= 85
                                                        ? "similarity-high"
                                                        : item.similarity >= 70
                                                            ? "similarity-medium"
                                                            : "similarity-low"
                                                }`}
                                            >
                                                {item.similarity >= 85
                                                    ? "Very Similar"
                                                    : item.similarity >= 70
                                                        ? "Good Match"
                                                        : "Possible Match"}
                                                {" · "}
                                                {item.similarity}%
                                            </div>

                                            <div className="find-item-details">
                                                <span>
                                                    <strong>Location:</strong>{" "}
                                                    {item.location}
                                                </span>

                                                <span>
                                                    <strong>Date lost:</strong>{" "}
                                                    {new Date(item.dateLost).toLocaleDateString()}
                                                </span>

                                                <span>
                                                    <strong>Reported by:</strong>{" "}
                                                    {item.user?.name || "User"}
                                                </span>
                                            </div>

                                            <Link
                                                to={`/item/${item._id}`}
                                                className="primary-button item-view-button"
                                            >
                                                View Details →
                                            </Link>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </section>

            {/* Browse and Nearby Search */}
            <section className="browse-items-section">
                <h2>Browse All Lost Items</h2>

                <section className="nearby-search-section">
                    <div>
                        <span className="eyebrow">LOCATION BASED SEARCH</span>
                        <h3>Find Items Near a Location</h3>
                        <p>
                            Search for a city, area or landmark to discover
                            nearby lost-item reports.
                        </p>
                    </div>

                    <form
                        className="nearby-search-form"
                        onSubmit={handleLocationSearch}
                    >
                        <input
                            type="search"
                            value={locationSearch}
                            onChange={(e) => setLocationSearch(e.target.value)}
                            placeholder="Enter city, area or landmark..."
                        />

                        <button
                            type="submit"
                            className="primary-button"
                            disabled={locationLoading}
                        >
                            {locationLoading ? "Searching..." : "Find Nearby"}
                        </button>
                    </form>

                    {locationError && (
                        <div className="error-message">
                            {locationError}
                        </div>
                    )}

                    {selectedLocation && (
                        <div className="nearby-selected-location">
                            <div>
                                <strong>Searching near:</strong>
                                <p>{selectedLocation.name}</p>
                            </div>

                            <button
                                type="button"
                                className="nearby-clear-button"
                                onClick={clearNearbySearch}
                            >
                                Clear Location
                            </button>
                        </div>
                    )}

                    {selectedLocation && (
                        <div className="nearby-radius-control">
                            <label htmlFor="nearby-radius">
                                Search radius
                            </label>

                            <select
                                id="nearby-radius"
                                value={radius}
                                onChange={(e) => setRadius(e.target.value)}
                            >
                                <option value="5">5 km</option>
                                <option value="10">10 km</option>
                                <option value="25">25 km</option>
                                <option value="50">50 km</option>
                            </select>
                        </div>
                    )}
                </section>
                {selectedLocation && (
                    <NearbyItemsMap
                        location={selectedLocation}
                        items={filteredItems}
                    />
                )}
                <section className="find-filters">
                    <input
                        type="search"
                        placeholder="Search item, description or location..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />

                    <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                    >
                        <option value="All">All Categories</option>
                        <option value="Electronics">Electronics</option>
                        <option value="Personal Accessories">
                            Personal Accessories
                        </option>
                        <option value="Documents">Documents</option>
                        <option value="Clothing">Clothing</option>
                        <option value="Bags">Bags</option>
                        <option value="Jewellery">Jewellery</option>
                        <option value="Other">Other</option>
                    </select>
                </section>

                {loading && <p>Loading lost items...</p>}

                {error && (
                    <div className="error-message">{error}</div>
                )}

                {!loading && !error && (
                    <>
                        <p className="find-count">
                            {filteredItems.length} item(s) found
                            {selectedLocation
                                ? ` within ${radius} km`
                                : ""}
                        </p>

                        {filteredItems.length === 0 ? (
                            <section className="empty-state">
                                <h2>No matching items found</h2>
                                <p>
                                    {selectedLocation
                                        ? "No reports with saved coordinates were found within this radius. Try increasing the radius or choosing another location."
                                        : "Try changing your search or category."}
                                </p>
                            </section>
                        ) : (
                            <section className="find-grid">
                                {filteredItems.map((item) => (
                                    <article className="find-card" key={item._id}>
                                        {item.image ? (
                                            <img
                                                src={`${API_BASE_URL}${item.image}`}
                                                alt={item.itemName}
                                                className="find-image"
                                            />
                                        ) : (
                                            <div className="find-image-placeholder">
                                                📦
                                                <span>No photo available</span>
                                            </div>
                                        )}

                                        <div className="find-card-content">
                                            <span className="report-category">
                                                {item.category}
                                            </span>

                                            <h2>{item.itemName}</h2>
                                            <p>{item.description}</p>

                                            <div className="find-item-details">
                                                <span>
                                                    <strong>Location:</strong>{" "}
                                                    {item.location}
                                                </span>

                                                {selectedLocation && (
                                                    <span className="nearby-distance">
                                                        <strong>Distance:</strong>{" "}
                                                        {item.distance.toFixed(1)} km away
                                                    </span>
                                                )}

                                                <span>
                                                    <strong>Date lost:</strong>{" "}
                                                    {new Date(item.dateLost).toLocaleDateString()}
                                                </span>

                                                <span>
                                                    <strong>Reported by:</strong>{" "}
                                                    {item.user?.name || "User"}
                                                </span>
                                            </div>

                                            <Link
                                                to={`/item/${item._id}`}
                                                className="primary-button item-view-button"
                                            >
                                                View Details →
                                            </Link>
                                        </div>
                                    </article>
                                ))}
                            </section>
                        )}
                    </>
                )}
            </section>
        </main>
    );
}

export default FindItems;
