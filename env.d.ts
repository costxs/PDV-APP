declare namespace NodeJS {
    interface ProcessEnv {
        /** URL do backend (padrão: https://savora-back.onrender.com). */
        EXPO_PUBLIC_API_URL?: string;
    }
}
