declare module "word-extractor" {
  class Document {
    getBody(): string;
  }

  class WordExtractor {
    extract(filePath: string): Promise<Document>;
  }

  export default WordExtractor;
}
