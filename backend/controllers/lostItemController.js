
const LostItem = require("../models/LostItem");
const path = require("path");

const {
    generateImageEmbedding,
    calculateSimilarity
} = require("../services/imageMatchingService");

// Validate map coordinates
const validateCoordinates = (latitude, longitude) => {
    if (
        latitude === undefined ||
        latitude === "" ||
        longitude === undefined ||
        longitude === ""
    ) {
        return null;
    }

    const lat = Number(latitude);
    const lng = Number(longitude);

    if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        lat < -90 ||
        lat > 90 ||
        lng < -180 ||
        lng > 180
    ) {
        return null;
    }

    return { latitude: lat, longitude: lng };
};

// Create a lost item report
const createLostItem = async (req, res) => {
    try {
        const {
            itemName,
            category,
            description,
            location,
            dateLost,
            latitude,
            longitude
        } = req.body;

        if (
            !itemName ||
            !category ||
            !description ||
            !location ||
            !dateLost
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required item details."
            });
        }

        const coordinates = validateCoordinates(
            latitude,
            longitude
        );

        if (!coordinates) {
            return res.status(400).json({
                success: false,
                message: "Please select a valid location on the map."
            });
        }

        let imageEmbedding = [];

        // Generate AI embedding if an image is uploaded
        if (req.file) {
            const imagePath = path.join(
                __dirname,
                "..",
                "uploads",
                req.file.filename
            );

            imageEmbedding =
                await generateImageEmbedding(imagePath);
        }

        const lostItem = await LostItem.create({
            user: req.user._id,
            itemName,
            category,
            description,
            location,
            latitude: coordinates.latitude,
            longitude: coordinates.longitude,
            dateLost,
            image: req.file
                ? `/uploads/${req.file.filename}`
                : "",
            imageEmbedding
        });

        const itemResponse = lostItem.toObject();
        delete itemResponse.imageEmbedding;

        res.status(201).json({
            success: true,
            message: "Lost item reported successfully.",
            item: itemResponse
        });
    } catch (error) {
        console.error("Create lost item error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to report lost item.",
            error: error.message
        });
    }
};

// Get all lost items
const getLostItems = async (req, res) => {
    try {
        const items = await LostItem.find({
            status: "lost"
        })
            .select("-imageEmbedding")
            .populate("user", "name email")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: items.length,
            items
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to retrieve lost items.",
            error: error.message
        });
    }
};

// Get reports created by the logged-in user
const getMyLostItems = async (req, res) => {
    try {
        const items = await LostItem.find({
            user: req.user._id
        })
            .select("-imageEmbedding")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: items.length,
            items
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to retrieve your reports.",
            error: error.message
        });
    }
};

// Update an existing lost item report
const updateLostItem = async (req, res) => {
    try {
        const { id } = req.params;

        const item = await LostItem.findById(id);

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Lost item not found."
            });
        }

        if (item.user.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to update this report."
            });
        }

        const allowedFields = [
            "itemName",
            "category",
            "description",
            "location",
            "dateLost"
        ];

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                if (
                    typeof req.body[field] !== "string" ||
                    !req.body[field].trim()
                ) {
                    return res.status(400).json({
                        success: false,
                        message: `${field} cannot be empty.`
                    });
                }

                item[field] = req.body[field].trim();
            }
        }

        // Update coordinates when supplied
        if (
            req.body.latitude !== undefined ||
            req.body.longitude !== undefined
        ) {
            const coordinates = validateCoordinates(
                req.body.latitude,
                req.body.longitude
            );

            if (!coordinates) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide valid location coordinates."
                });
            }

            item.latitude = coordinates.latitude;
            item.longitude = coordinates.longitude;
        }

        // Replace image and regenerate embedding
        if (req.file) {
            const imagePath = path.join(
                __dirname,
                "..",
                "uploads",
                req.file.filename
            );

            const newEmbedding =
                await generateImageEmbedding(imagePath);

            item.image = `/uploads/${req.file.filename}`;
            item.imageEmbedding = newEmbedding;
        }

        await item.save();

        const itemResponse = item.toObject();
        delete itemResponse.imageEmbedding;

        res.status(200).json({
            success: true,
            message: "Lost item updated successfully.",
            item: itemResponse
        });
    } catch (error) {
        console.error("Update lost item error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to update lost item.",
            error: error.message
        });
    }
};

// Delete an existing lost item report
const deleteLostItem = async (req, res) => {
    try {
        const { id } = req.params;

        const item = await LostItem.findById(id);

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Lost item not found."
            });
        }

        if (item.user.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to delete this report."
            });
        }

        await item.deleteOne();

        res.status(200).json({
            success: true,
            message: "Lost item deleted successfully."
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to delete lost item.",
            error: error.message
        });
    }
};

// Mark a lost item as found
const markItemAsFound = async (req, res) => {
    try {
        const { id } = req.params;

        const item = await LostItem.findById(id);

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Lost item not found."
            });
        }

        if (item.user.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to update this report."
            });
        }

        if (item.status === "found") {
            return res.status(400).json({
                success: false,
                message: "This item is already marked as found."
            });
        }

        item.status = "found";

        await item.save();

        res.status(200).json({
            success: true,
            message: "Item successfully marked as found.",
            item
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to mark item as found.",
            error: error.message
        });
    }
};

// Find visually similar lost items using AI image embeddings
const findSimilarItems = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please upload an image to find similar items."
            });
        }

        const imagePath = path.join(
            __dirname,
            "..",
            "uploads",
            req.file.filename
        );

        const searchEmbedding =
            await generateImageEmbedding(imagePath);

        const query = {
            status: "lost",
            user: { $ne: req.user._id },
            imageEmbedding: { $exists: true, $ne: [] }
        };

        const items = await LostItem.find(query)
            .select("-imageEmbedding")
            .populate("user", "name")
            .sort({ createdAt: -1 });

        const itemsWithEmbeddings = await LostItem.find(query)
            .select("imageEmbedding");

        const embeddingMap = new Map(
            itemsWithEmbeddings.map(item => [
                item._id.toString(),
                item.imageEmbedding
            ])
        );

        const matches = items
            .map(item => {
                const storedEmbedding = embeddingMap.get(
                    item._id.toString()
                );

                const similarity = calculateSimilarity(
                    searchEmbedding,
                    storedEmbedding
                );

                return {
                    ...item.toObject(),
                    similarity: Math.round(similarity * 100)
                };
            })
            .filter(item => item.similarity >= 50)
            .sort((a, b) => b.similarity - a.similarity);

        res.status(200).json({
            success: true,
            message: "AI image matching completed.",
            count: matches.length,
            matches
        });

    } catch (error) {
        console.error("AI image matching error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to find similar items.",
            error: error.message
        });
    }
};

module.exports = {
    createLostItem,
    getLostItems,
    getMyLostItems,
    updateLostItem,
    deleteLostItem,
    markItemAsFound,
    findSimilarItems
};
