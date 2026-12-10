
const Message = require("../models/Message");
const LostItem = require("../models/LostItem");
const Notification = require("../models/Notification");

// Send a message to an item's reporter
const sendMessage = async (req, res) => {
    try {
        const { itemId, message } = req.body;

        if (!itemId || !message || !message.trim()) {
            return res.status(400).json({
                success: false,
                message: "Item ID and message are required."
            });
        }

        if (message.trim().length > 2000) {
            return res.status(400).json({
                success: false,
                message: "Message cannot exceed 2000 characters."
            });
        }

        const item = await LostItem.findById(itemId);

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Lost item not found."
            });
        }

        const senderId = req.user._id;
        const recipientId = item.user;

        if (senderId.toString() === recipientId.toString()) {
            return res.status(403).json({
                success: false,
                message: "You cannot message yourself."
            });
        }

        const newMessage = await Message.create({
            sender: senderId,
            recipient: recipientId,
            lostItem: item._id,
            message: message.trim()
        });

        // Create a notification for the item reporter
        await Notification.create({
            recipient: recipientId,
            sender: senderId,
            type: "new_message",
            title: "New Message Received",
            message: `${req.user.name} sent you a message about ${item.itemName}.`,
            relatedItem: item._id
        });

        res.status(201).json({
            success: true,
            message: "Message sent successfully.",
            data: newMessage
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Get messages received by the logged-in user
const getMyMessages = async (req, res) => {
    try {
        const messages = await Message.find({
            recipient: req.user._id
        })
            .populate("sender", "name")
            .populate("lostItem", "itemName")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: messages.length,
            messages
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
    sendMessage,
    getMyMessages
};
