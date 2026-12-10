
const { pipeline } = require("@huggingface/transformers");

let imageEmbeddingPipeline = null;

async function getImageEmbeddingPipeline() {
    if (!imageEmbeddingPipeline) {
        console.log("Loading AI image matching model...");

        imageEmbeddingPipeline = await pipeline(
            "image-feature-extraction",
            "Xenova/clip-vit-base-patch32"
        );

        console.log("AI image matching model loaded.");
    }

    return imageEmbeddingPipeline;
}

async function generateImageEmbedding(imagePath) {
    const extractor = await getImageEmbeddingPipeline();

    const result = await extractor(imagePath, {
        pooling: "mean",
        normalize: true
    });

    return Array.from(result.data);
}

function calculateSimilarity(embeddingA, embeddingB) {
    if (
        !Array.isArray(embeddingA) ||
        !Array.isArray(embeddingB) ||
        embeddingA.length !== embeddingB.length ||
        embeddingA.length === 0
    ) {
        return 0;
    }

    let dotProduct = 0;
    let magnitudeA = 0;
    let magnitudeB = 0;

    for (let i = 0; i < embeddingA.length; i++) {
        dotProduct += embeddingA[i] * embeddingB[i];
        magnitudeA += embeddingA[i] ** 2;
        magnitudeB += embeddingB[i] ** 2;
    }

    if (magnitudeA === 0 || magnitudeB === 0) {
        return 0;
    }

    return dotProduct / (
        Math.sqrt(magnitudeA) * Math.sqrt(magnitudeB)
    );
}

module.exports = {
    generateImageEmbedding,
    calculateSimilarity
};
