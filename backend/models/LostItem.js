
const mongoose = require("mongoose");

const lostItemSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        itemName: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },
        category: {
            type: String,
            required: true,
            trim: true
        },
        description: {
            type: String,
            required: true,
            trim: true,
            maxlength: 1000
        },
        location: {
            type: String,
            required: true,
            trim: true,
            maxlength: 500
        },
        latitude: {
            type: Number,
            default: null
        },
        longitude: {
            type: Number,
            default: null
        },
        dateLost: {
            type: Date,
            required: true
        },
        image: {
            type: String,
            default: ""
        },
        imageEmbedding: {
            type: [Number],
            default: []
        },
        status: {
            type: String,
            enum: ["lost", "found", "closed"],
            default: "lost"
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("LostItem", lostItemSchema);
