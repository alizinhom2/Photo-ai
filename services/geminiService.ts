
import { GoogleGenAI } from "@google/genai";

/**
 * Generates a solo portrait with hard-locked identity preservation.
 * The model is instructed to treat the face as a fixed pixel asset.
 */
export const generateFaceVariations = async (
  base64Image: string,
  userPrompt: string
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const base64Data = base64Image.split(',')[1] || base64Image;
  const mimeType = base64Image.split(';')[0].split(':')[1] || 'image/png';

  const systemInstruction = `
    TASK: FIXED ASSET REPLICATION (IDENTITY LOCK).
    ROLE: Pixel-Perfect Compositor.
    
    STRICT DIRECTIVES:
    1. THE SUBJECT: The face in the provided image is a FIXED ASSET. Do not generate a new face based on it. You MUST replicate every unique pixel-detail of this person's identity (bone structure, eye geometry, iris pattern, skin imperfections).
    2. THE CLONE: The person in the output must be 100% identical to the person in the input. Zero deviation.
    3. MODIFICATION LIMITS: Change ONLY the background and clothing as specified: "${userPrompt || "A high-end professional studio portrait"}".
    4. NO AI HALLUCINATION: If the face looks different even by 1%, it is a failure. 
    
    STYLE: Professional 8K photography, sharp focus on facial features.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ inlineData: { data: base64Data, mimeType } }, { text: systemInstruction }],
      },
    });

    let imageUrl = '';
    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          imageUrl = `data:image/png;base64,${part.inlineData.data}`;
          break;
        }
      }
    }
    
    if (!imageUrl) throw new Error("فشل استنساخ الوجه. تأكد من جودة الصورة المرفوعة.");
    return imageUrl;
  } catch (error: any) {
    console.error("Solo Generation Error:", error);
    throw error;
  }
};

/**
 * Generates a group photo by treating multiple source images as "Hard Assets".
 * Instructs the model to perform a multi-subject composition without face modification.
 */
export const generateGroupPhoto = async (
  base64Images: string[],
  userPrompt: string
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const imageParts = base64Images.map((img, index) => ({
    inlineData: {
      data: img.split(',')[1] || img,
      mimeType: img.split(';')[0].split(':')[1] || 'image/png'
    }
  }));

  const systemInstruction = `
    TASK: MULTI-SUBJECT RIGID COMPOSITION.
    REFERENCE: I have provided ${base64Images.length} separate facial assets.
    
    IDENTITY MANDATE (NON-NEGOTIABLE):
    1. ZERO HALLUCINATION: You are forbidden from creating "inspired" faces. You must CLONE the ${base64Images.length} people provided exactly.
    2. ASSET MAPPING: Map each source image 1:1 to a person in the final scene. Person 1 in the final image must be a 100% pixel-clone of Source 1. Person 2 must be a 100% pixel-clone of Source 2, etc.
    3. NO BLENDING: Do not average features. Keep facial architecture, eyes, nose, and distinct markings of each person 100% intact.
    4. COMPOSITION: Place these specific people together in this context: "${userPrompt || "Standing together in a unified group shot, realistic studio lighting"}".
    5. GENERATIVE PARTS: Only the background, bodies, and clothing can be generated. The FACES must be hard-copied from source.
    
    QUALITY: Photorealistic, 8k, every face must be clear, recognizable, and identical to the source.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [...imageParts, { text: systemInstruction }],
      },
    });

    let imageUrl = '';
    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          imageUrl = `data:image/png;base64,${part.inlineData.data}`;
          break;
        }
      }
    }

    if (!imageUrl) {
      throw new Error("فشل دمج الوجوه الأصلية. تأكد من أن الوجوه واضحة تماماً وغير مغطاة.");
    }
    return imageUrl;
  } catch (error: any) {
    console.error("Group Generation Error:", error);
    throw error;
  }
};
