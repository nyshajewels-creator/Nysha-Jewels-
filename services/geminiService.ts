import { GoogleGenAI } from "@google/genai";
import { Order, OrderStatus } from "../types";

// Initialize Gemini Client
// Note: In a production app, this would be handled via a backend proxy to secure the key.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const generateCustomerMessage = async (order: Order): Promise<string> => {
  if (!process.env.API_KEY) return "Error: API Key missing.";

  const prompt = `
    You are a helpful assistant for a jewelry shop. 
    Write a short, polite WhatsApp message to customer ${order.customerName}.
    
    Context:
    - Order Item: ${order.itemType}
    - Order Status: ${order.status}
    - Delivery Date: ${order.deliveryDate}
    - Balance Remaining: ${order.priceEstimate - order.advancePayment}
    
    If the status is 'Completed', ask them to come collect it.
    If 'Pending' or 'In Process', just give a reassuring update.
    Keep it professional but warm. Max 50 words.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    return response.text || "Could not generate message.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Error generating message. Please check your network.";
  }
};

export const generateDesignDescription = async (keywords: string): Promise<string> => {
  if (!process.env.API_KEY) return "Error: API Key missing.";

  const prompt = `
    You are an expert jewelry designer.
    Based on these keywords: "${keywords}", 
    write a detailed, technical description for a jewelry order card (Job Card) for the karigar (goldsmith).
    Include details about setting, texture, and style.
    Keep it concise (under 40 words).
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    return response.text || "Could not generate description.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Error generating description.";
  }
};