export type ImageFile = {
  file: File;
  preview: string;
};

export type GeminiImage = {
  data: string;
  mimeType: string;
};

export type AdGenerationResult = {
  image: string;
  script: string;
};
