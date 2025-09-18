import { GoogleGenAI, Type } from "@google/genai";
import { GeminiImage, AdGenerationResult } from "../types";
import { MAX_GENERATED_IMAGES } from "../constants";

// Assume API_KEY is set in the environment
const API_KEY = process.env.API_KEY;
if (!API_KEY) {
  throw new Error("API_KEY environment variable not set");
}
const ai = new GoogleGenAI({ apiKey: API_KEY });

const fileToGeminiImage = async (file: File): Promise<GeminiImage> => {
    const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve((reader.result as string).split(',')[1]);
        reader.onerror = (error) => reject(error);
    });
    return {
        data: base64,
        mimeType: file.type,
    };
};

export const generateAdContent = async (
    characterFile: File,
    productFiles: File[],
    setLoadingMessage: (message: string) => void
): Promise<{ results: AdGenerationResult[] }> => {
    
    // Step 1: Convert all files to Gemini-compatible format
    const characterImage = await fileToGeminiImage(characterFile);
    const productImages = await Promise.all(productFiles.map(fileToGeminiImage));

    const imageParts = [
      { inlineData: characterImage },
      ...productImages.map(img => ({ inlineData: img }))
    ];

    // Step 2: Generate creative prompts for the images
    setLoadingMessage('Generating creative advertising concepts...');
    const promptGenerationResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: {
            parts: [
                {
                    text: `Analyze the character in the first image and the products in the following images. 
                    Generate exactly ${MAX_GENERATED_IMAGES} creative, visually distinct, and detailed text-to-image prompts for a professional advertising campaign.
                    The prompts should describe compelling, family-friendly scenes featuring the character interacting naturally and positively with one or more products.
                    Focus on high-quality, professional photography styles. For example: "A professional photograph of [character]..."
                    Ensure each prompt evokes a different mood or theme (e.g., one luxurious, one adventurous, one casual, one futuristic).
                    Do not include any controversial, unsafe, or sensitive content.
                    Return the result as a JSON array of strings.`
                },
                ...imageParts,
            ],
        },
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.ARRAY,
                items: {
                    type: Type.STRING,
                    description: 'A detailed text-to-image prompt.'
                }
            }
        }
    });

    const promptsText = promptGenerationResponse.text;
    let imagePrompts: string[] = [];
    try {
        imagePrompts = JSON.parse(promptsText);
        if (!Array.isArray(imagePrompts) || imagePrompts.length === 0) {
            throw new Error('Could not parse valid prompts from the model.');
        }
    } catch(e) {
        console.error("Failed to parse prompts:", promptsText);
        throw new Error("Failed to generate creative concepts. Please try again.");
    }
    
    // Step 3: Generate images from the prompts
    setLoadingMessage(`Generating ${MAX_GENERATED_IMAGES} ad images... (this can take a moment)`);
    const imageGenerationPromises = imagePrompts.map(prompt => 
        ai.models.generateImages({
            model: 'imagen-4.0-generate-001',
            prompt: prompt,
            config: {
                numberOfImages: 1,
                outputMimeType: 'image/jpeg',
                aspectRatio: '9:16'
            }
        })
    );

    const imageGenerationResults = await Promise.allSettled(imageGenerationPromises);

    const successfulImages: { data: string; mimeType: string, url: string }[] = [];

    imageGenerationResults.forEach((result, index) => {
        if (result.status === 'fulfilled') {
            const imageData = result.value.generatedImages?.[0]?.image?.imageBytes;
            if (imageData) {
                successfulImages.push({ 
                    data: imageData, 
                    mimeType: 'image/jpeg',
                    url: `data:image/jpeg;base64,${imageData}`
                });
            } else {
                 console.warn('Image generation succeeded but returned no image data for prompt:', imagePrompts[index]);
            }
        } else {
            console.error(`Image generation failed for prompt "${imagePrompts[index]}":`, result.reason);
        }
    });

    if (successfulImages.length === 0) {
        throw new Error('Image generation failed for all prompts. This could be due to safety filters or a temporary issue. Please try different images or try again later.');
    }


    // Step 4: Generate a short video script for EACH successful image
    setLoadingMessage(`Creating video prompts for ${successfulImages.length} images...`);
    
    const scriptGenerationPromises = successfulImages.map(imageData => {
        const scriptPromptText = `Based on the provided image, create a short, concise, and dynamic video prompt (under 40 words) suitable for an AI video generation model like Groq, Sora, or Pika. The prompt should describe a 3-5 second video clip that brings the scene in the image to life. Focus on action, camera movement, and mood. The output must be only the prompt text, ready to be used directly. Do not use markdown or JSON.`;

        return ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: {
                parts: [
                    { text: scriptPromptText },
                    { inlineData: { data: imageData.data, mimeType: imageData.mimeType } }
                ]
            }
        });
    });

    const scriptGenerationResults = await Promise.allSettled(scriptGenerationPromises);

    const results: AdGenerationResult[] = [];

    scriptGenerationResults.forEach((result, index) => {
        if (result.status === 'fulfilled' && result.value.text) {
            results.push({
                image: successfulImages[index].url,
                script: result.value.text.trim()
            });
        } else {
            console.error(`Script generation failed for image ${index}:`, result.status === 'rejected' ? result.reason : 'No text content');
        }
    });

    return {
        results
    };
};
