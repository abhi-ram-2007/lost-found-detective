import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";
import LocationPicker from "../components/LocationPicker";

function ReportLostItem() {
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
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [submitting, setSubmitting] = useState(false);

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

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {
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

    const removeImage = () => {
        if (preview) {
            URL.revokeObjectURL(preview);
        }

        setImage(null);
        setPreview("");

        const input = document.getElementById("item-image");
        if (input) input.value = "";
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");

        if (
            !formData.location ||
            formData.latitude === "" ||
            formData.longitude === ""
        ) {
            setError("Please select your last seen location on the map.");
            return;
        }

        setSubmitting(true);

        try {
            const data = new FormData();

            Object.entries(formData).forEach(([key, value]) => {
                data.append(key, value);
            });

            if (image) {
                data.append("image", image);
            }

            const response = await api.createLostItem(data, token);

            setSuccess(response.message);

            if (preview) {
                URL.revokeObjectURL(preview);
            }

            setImage(null);
            setPreview("");

            setFormData({
                itemName: "",
                category: "",
                description: "",
                location: "",
                latitude: "",
                longitude: "",
                dateLost: ""
            });

            setTimeout(() => {
                navigate("/my-reports");
            }, 1200);

        } catch (err) {
            setError(err.message);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <main className="form-page">
            <section className="form-card">
                <Link to="/dashboard" className="back-link">
                    ← Back to Dashboard
                </Link>

                <p className="eyebrow">LOST & FOUND DETECTIVE</p>
                <h1>Report a Lost Item</h1>

                <p className="subtitle">
                    Provide the details and a photo of your missing item.
                </p>

                {error && (
                    <div className="error-message">{error}</div>
                )}

                {success && (
                    <div className="success-message">{success}</div>
                )}

                <form onSubmit={handleSubmit}>
                    <label>Item Name</label>
                    <input
                        type="text"
                        name="itemName"
                        placeholder="e.g. Black wallet"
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
                        placeholder="Describe your lost item..."
                        value={formData.description}
                        onChange={handleChange}
                        maxLength={1000}
                        rows={4}
                        required
                    />

                    <label>Last Seen Location</label>

                    <LocationPicker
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

                    <label>Item Photo (Optional)</label>

                    <div className="image-upload-area">
                        <input
                            id="item-image"
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={handleImageChange}
                        />

                        <p>Choose a photo of your lost item</p>
                        <small>JPG, PNG or WEBP · Maximum 5 MB</small>
                    </div>

                    {preview && (
                        <div className="image-preview">
                            <img
                                src={preview}
                                alt="Selected lost item"
                            />

                            <button
                                type="button"
                                className="remove-image-button"
                                onClick={removeImage}
                            >
                                Remove Photo
                            </button>
                        </div>
                    )}

                    <button
                        type="submit"
                        className="primary-button"
                        disabled={submitting}
                    >
                        {submitting ? "Submitting..." : "Submit Report"}
                    </button>
                </form>
            </section>
        </main>
    );
}

export default ReportLostItem;
