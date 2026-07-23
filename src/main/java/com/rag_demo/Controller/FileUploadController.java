package com.rag_demo.Controller;

import com.rag_demo.Service.ChunkingService;
import org.apache.tika.parser.microsoft.onenote.fsshttpb.streamobj.chunking.ChunkingFactory;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.document.Document;
import org.springframework.ai.document.DocumentReader;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.ai.embedding.EmbeddingResponse;
import org.springframework.ai.reader.pdf.PagePdfDocumentReader;
import org.springframework.ai.reader.tika.TikaDocumentReader;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.InputStreamResource;
import org.springframework.core.io.Resource;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;


import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class FileUploadController {
    ChunkingFactory chunkingFactory;


    @Autowired
    public ChunkingService chunkingService;

    @Autowired
    private VectorStore vectorStore;

    @Autowired
    private EmbeddingModel embeddingModel;
    private final ChatClient chatClient;

    public FileUploadController(ChatClient chatClient) {
        this.chatClient = chatClient;
    }


    @PostMapping("/upload")
    public ResponseEntity<String> upload(@RequestParam("file") MultipartFile file) {
        try {
            // Extract content
            DocumentReader reader;
            String filename = file.getOriginalFilename();


            Resource resource = new InputStreamResource(file.getInputStream());

            if (filename != null && filename.endsWith(".pdf")) {
                reader = new PagePdfDocumentReader(resource);
            } else if (filename != null &&
                    (filename.endsWith(".docx") || filename.endsWith(".doc"))) {
                reader = new TikaDocumentReader(resource);
            } else {
                return ResponseEntity.badRequest().body("Only PDF and DOCX allowed");
            }

            List<Document> documents = reader.read();

            List<Document> cleanedDocuments = documents.stream()
                    .map(doc -> {

                        String prompt = """
                          You are an expert document formatting assistant.

                          Clean the following extracted document.

                           Rules:
                           - Do not summarize.
                           - Do not change meaning.
                           - Preserve headings.
                           - Preserve tables.
                           - Remove broken line breaks.
                           - Remove repeated headers and footers.
                           - Return only the cleaned text.

                           Document:

                           %s
                           """.formatted(doc.getText());

                        String cleanedText = chatClient.prompt()
                                .user(prompt)
                                .call()
                                .content();


                        Map<String, Object> metadata = new HashMap<>(doc.getMetadata());

                        metadata.entrySet().removeIf(entry -> entry.getValue() == null);

                        return new Document(cleanedText, metadata);

                    })
                    .toList();



//            String content = documents.stream()
//                    .map(Document::getText)
//                    .collect(Collectors.joining("\n"));

              List<Document> chunks = chunkingService.split(cleanedDocuments);
//            System.out.println("Chunks to store: " + chunks.size());
//            System.out.println("First chunk content: " + chunks.get(0).getText().substring(0, 100));

             vectorStore.add(chunks);

//            EmbeddingResponse response =
//                    embeddingModel.embedForResponse(chunks);
//            System.out.println(response);



//


            // Now you have the text. Feed it to your VectorStore.
            // vectorStore.add(documents); // Split and store as needed



            return ResponseEntity.ok("Content extracted. Length: " );

        } catch (Exception e) {
            return ResponseEntity.internalServerError().body("Failed: " + e.getMessage());
        }
    }
}
