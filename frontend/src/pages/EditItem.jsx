
import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api, API_BASE_URL } from "../services/api";
import LocationPicker from "../components/LocationPicker";

function EditItem() {
    const { id } = useParams();
    const { token } = useAuth();
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        itemName: "",
        category: "",
        description: "",
        location: "",
        latitude: "",
        longitude: "",
        dateLost: ""
    });

    const [image, setImage] = useState(null);
    const [preview, setPreview] = useState("");
    const [existingImage, setExistingImage] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        const fetchItem = async () => {
            try {
                const response = await api.getMyLostItems(token);

                const item = (response.items || []).find(
                    (entry) => entry._id === id
                );

                if (!item) {
                    setError("Report not found or you do not own this report.");
                    return;
                }

                setFormData({
                    itemName: item.itemName,
                    category: item.category,
                    description: item.description,
                    location: item.location,
                    latitude: item.latitude ?? "",
                    longitude: item.longitude ?? "",
                    dateLost: new Date(item.dateLost)
                        .toISOString()
                        .split("T")[0]
                });

                setExistingImage(item.image || "");
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchItem();
    }, [id, token]);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const handleLocationChange = (locationData) => {
        setFormData((previous) => ({
            ...previous,
            location: locationData.location,
            latitude: locationData.latitude,
            longitude: locationData.longitude
        }));

        setError("");
    };

    const handleImageChange = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
            setError("Please select a JPG, PNG, or WEBP image.");
            e.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setError("Image size must be less than 5 MB.");
            e.target.value = "";
            return;
        }

        if (preview) {
            URL.revokeObjectURL(preview);
        }

        setError("");
        setImage(file);
        setPreview(URL.createObjectURL(file));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");
        setSubmitting(true);

        try {
            const data = new FormData();

            Object.entries(formData).forEach(([key, value]) => {
                if (
                    (key === "latitude" || key === "longitude") &&
                    (value === "" || value === null || value === undefined)
                ) {
                    return;
                }

                data.append(key, value);
            });

            if (image) {
                data.append("image", image);
            }

            const response = await api.updateLostItem(id, data, token);

            setSuccess(response.message);

            if (preview) {
                URL.revokeObjectURL(preview);
            }

            setTimeout(() => {
                navigate("/my-reports");
            }, 1000);
        } catch (err) {
            setError(err.message);
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <main className="form-page">
                <p>Loading report details...</p>
            </main>
        );
    }

    if (error && !formData.itemName) {
        return (
            <main className="form-page">
                <section className="form-card">
                    <div className="error-message">{error}</div>
                    <Link to="/my-reports" className="primary-button">
                        Back to My Reports
                    </Link>
                </section>
            </main>
        );
    }

    return (
        <main className="form-page">
            <section className="form-card">
                <Link to="/my-reports" className="back-link">
                    ← Back to My Reports
                </Link>

                <p className="eyebrow">LOST & FOUND DETECTIVE</p>
                <h1>Edit Lost Item Report</h1>

                <p className="subtitle">
                    Update the details of your reported item.
                </p>

                {error && <div className="error-message">{error}</div>}
                {success && <div className="success-message">{success}</div>}

                <form onSubmit={handleSubmit}>
                    <label>Item Name</label>
                    <input
                        type="text"
                        name="itemName"
                        value={formData.itemName}
                        onChange={handleChange}
                        maxLength={100}
                        required
                    />

                    <label>Category</label>
                    <select
                        name="category"
                        value={formData.category}
                        onChange={handleChange}
                        required
                    >
                        <option value="">Select a category</option>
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

                    <label>Description</label>
                    <textarea
                        name="description"
                        value={formData.description}
                        onChange={handleChange}
                        maxLength={1000}
                        rows={4}
                        required
                    />

                    <label>Last Seen Location</label>

                    <LocationPicker
                        initialLocation={{
                            location: formData.location,
                            latitude: formData.latitude,
                            longitude: formData.longitude
                        }}
                        onChange={handleLocationChange}
                    />

                    <label>Date Lost</label>
                    <input
                        type="date"
                        name="dateLost"
                        value={formData.dateLost}
                        onChange={handleChange}
                        max={new Date().toISOString().split("T")[0]}
                        required
                    />

                    <label>Current Photo</label>

                    {preview ? (
                        <div className="image-preview">
                            <img src={preview} alt="New item preview" />
                        </div>
                    ) : existingImage ? (
                        <div className="image-preview">
                            <img
                                src={`${API_BASE_URL}${existingImage}`}
                                alt="Current lost item"
                            />
                        </div>
                    ) : (
                        <p>No photo currently uploaded.</p>
                    )}

                    <label>Choose a Replacement Photo (Optional)</label>

                    <div className="image-upload-area">
                        <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={handleImageChange}
                        />
                        <p>
                            Choose a new photo if you want to replace
                            the current one.
                        </p>
                        <small>JPG, PNG or WEBP · Maximum 5 MB</small>
                    </div>

                    <button
                        type="submit"
                        className="primary-button"
                        disabled={submitting}
                    >
                        {submitting ? "Saving..." : "Save Changes"}
                    </button>
                </form>
            </section>
        </main>
    );
}

export default EditItem;
