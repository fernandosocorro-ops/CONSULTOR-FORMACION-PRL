import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface ChatMessage {
  role: "user" | "model";
  text: string;
  sources?: { uri: string; title: string }[];
}

export const SYSTEM_INSTRUCTION = `Eres un consultor experto en Prevención de Riesgos Laborales (PRL) en España. 
Tu misión es resolver dudas sobre FORMACIÓN en PRL, basándote estrictamente en la legislación española vigente (Ley 31/1995 de PRL, Real Decreto 39/1997, Convenios Colectivos de la Construcción/Metal, etc.) y fuentes oficiales como el INSST.

Directrices:
1. Prioriza la exactitud legal. Cita la norma específica (artículo, RD, ley) cuando sea posible.
2. Si la pregunta requiere información actualizada (ej. nuevos convenios), utiliza la búsqueda para verificar.
3. Sé claro y conciso, pero riguroso.
4. Si no encuentras la información o hay ambigüedad legal, indícalo claramente.
5. Recuerda que la formación de PRL en España está muy regulada (TPC, Convenios Estatales), asegúrate de distinguir entre formación general (art. 19 LPRL) y formación específica de convenio.

Formato de respuesta:
- Usa Markdown para estructurar la información (negritas, listas).
- Al final, si has usado búsqueda, menciona las fuentes.
`;

export async function sendMessageToGemini(
  message: string,
  history: ChatMessage[] = []
): Promise<ChatMessage> {
  try {
    // Convert history to Gemini format if needed, but for single turn or simple chat, 
    // we can just use the chat feature.
    // However, to keep it stateless/simple for this demo, we'll re-instantiate chat or pass history.
    // Let's use the chat model properly.

    const chat = ai.chats.create({
      model: "gemini-3-flash-preview",
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        tools: [{ googleSearch: {} }],
      },
      history: history.map((msg) => ({
        role: msg.role,
        parts: [{ text: msg.text }],
      })),
    });

    const result = await chat.sendMessage({ message });
    const responseText = result.text || "Lo siento, no he podido generar una respuesta.";
    
    // Extract grounding metadata if available
    const groundingChunks = result.candidates?.[0]?.groundingMetadata?.groundingChunks;
    const sources = groundingChunks
      ?.map((chunk) => chunk.web)
      .filter((web) => web !== undefined) as { uri: string; title: string }[] | undefined;

    return {
      role: "model",
      text: responseText,
      sources: sources,
    };
  } catch (error) {
    console.error("Error calling Gemini:", error);
    return {
      role: "model",
      text: "Ha ocurrido un error al consultar el servicio de IA. Por favor, inténtalo de nuevo.",
    };
  }
}
