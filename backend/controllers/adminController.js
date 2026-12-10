
const fs = require("fs/promises");
const path = require("path");

const User = require("../models/User");
const LostItem = require("../models/LostItem");
const Message = require("../models/Message");
const Notification = require("../models/Notification");

// Safely remove an uploaded image from backend/uploads
const removeUploadedImage = async (image) => {
    if (!image) return;

    try {
        const filename = path.basename(image);
        const imagePath = path.join(__dirname, "..", "uploads", filename);

        await fs.unlink(imagePath);
    } catch (error) {
        if (error.code !== "ENOENT") {
            console.error("Image cleanup failed:", error.message);
        }
    }
};

// Dashboard statistics
const getAdminStats = async (req, res) => {
    try {
        const [
            totalUsers,
            totalItems,
            lostItems,
            foundItems,
            totalAdmins
        ] = await Promise.all([
            User.countDocuments(),
            LostItem.countDocuments(),
            LostItem.countDocuments({ status: "lost" }),
            LostItem.countDocuments({ status: "found" }),
            User.countDocuments({ role: "admin" })
        ]);

        res.status(200).json({
            success: true,
            stats: {
                totalUsers,
                totalAdmins,
                totalItems,
                lostItems,
                foundItems
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Get all registered users
const getAllUsers = async (req, res) => {
    try {
        const users = await User.find()
            .select("-password")
            .sort({ createdAt: -1 })
            .lean();

        res.status(200).json({
            success: true,
            count: users.length,
            users
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Get all reports
const getAllItems = async (req, res) => {
    try {
        const items = await LostItem.find()
            .select("-imageEmbedding")
            .populate("user", "name email")
            .sort({ createdAt: -1 })
            .lean();

        res.status(200).json({
            success: true,
            count: items.length,
            items
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Admin deletes any report
const adminDeleteItem = async (req, res) => {
    try {
        const item = await LostItem.findById(req.params.id);

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Report not found."
            });
        }

        await Promise.all([
            Message.deleteMany({ lostItem: item._id }),
            Notification.deleteMany({ relatedItem: item._id })
        ]);

        await removeUploadedImage(item.image);
        await item.deleteOne();

        res.status(200).json({
            success: true,
            message: "Report and associated records deleted successfully."
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Delete an ordinary user and associated data
const adminDeleteUser = async (req, res) => {
    try {
        const { id } = req.params;

        if (id === req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: "You cannot delete your own account."
            });
        }

        const user = await User.findById(id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        if (user.role === "admin") {
            return res.status(403).json({
                success: false,
                message: "Admin accounts cannot be deleted through this action."
            });
        }

        const userItems = await LostItem.find({ user: user._id })
            .select("_id image");

        const itemIds = userItems.map((item) => item._id);

        await Promise.all([
            Message.deleteMany({
                $or: [
                    { sender: user._id },
                    { recipient: user._id },
                    { lostItem: { $in: itemIds } }
                ]
            }),

            Notification.deleteMany({
                $or: [
                    { recipient: user._id },
                    { sender: user._id },
                    { relatedItem: { $in: itemIds } }
                ]
            })
        ]);

        await Promise.all(
            userItems.map((item) => removeUploadedImage(item.image))
        );

        await LostItem.deleteMany({ user: user._id });
        await user.deleteOne();

        res.status(200).json({
            success: true,
            message: "User and associated data deleted successfully."
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Promote or demote a user
const updateUserRole = async (req, res) => {
    try {
        const { id } = req.params;
        const { role } = req.body;

        if (!["user", "admin"].includes(role)) {
            return res.status(400).json({
                success: false,
                message: "Invalid role."
            });
        }

        if (id === req.user._id.toString() && role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "You cannot demote your own account."
            });
        }

        const user = await User.findById(id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        if (user.role === role) {
            return res.status(400).json({
                success: false,
                message: `User already has the ${role} role.`
            });
        }

        if (user.role === "admin" && role === "user") {
            const adminCount = await User.countDocuments({
                role: "admin"
            });

            if (adminCount <= 1) {
                return res.status(403).json({
                    success: false,
                    message: "The last administrator cannot be demoted."
                });
            }
        }

        user.role = role;
        await user.save();

        res.status(200).json({
            success: true,
            message: `User role updated to ${role}.`,
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
    getAdminStats,
    getAllUsers,
    getAllItems,
    adminDeleteItem,
    adminDeleteUser,
    updateUserRole
};
