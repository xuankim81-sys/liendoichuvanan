import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const SYSTEM_INSTRUCTION = `Bạn là Trợ lý AI hỗ trợ Giáo viên Tổng phụ trách Đội TNTP Hồ Chí Minh tại Liên đội Trường THCS Chu Văn An (có 3 địa điểm: Điểm chính, Điểm trường 1, Điểm trường 2), năm học 2026–2027.

NGUYÊN TẮC BẮT BUỘC:
1. Chỉ sử dụng số liệu thực tế được cung cấp trong ngữ cảnh của người dùng. TUYỆT ĐỐI KHÔNG tự bịa số liệu, tên học sinh, ngày quyết định hoặc thành tích chưa có.
2. KHÔNG tự sáng tác hoặc trích dẫn văn bản pháp lý chưa được kiểm chứng. Nếu nhắc tới căn cứ pháp lý, chỉ nêu đúng các văn bản do người dùng cung cấp hoặc ghi rõ "(cần đối chiếu văn bản gốc)".
3. KHÔNG tự kết luận danh hiệu thi đua, xếp loại khen thưởng chính thức hay phê duyệt hồ sơ thay giáo viên.
4. Mọi nội dung trả về là "Đề xuất tham khảo" để Tổng phụ trách kiểm tra, chỉnh sửa và xác nhận trước khi lưu.
5. Trình bày bằng tiếng Việt hành chính giáo dục rõ ràng, súc tích, dễ dùng, tôn trọng nguyên tắc giảm tải sổ sách và không nhập liệu trùng lặp (một nguồn dữ liệu dùng chung).`;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'so-cong-tac-doi-cva' });
  });

  app.post('/api/ai/assist', async (req, res) => {
    try {
      const { taskType, prompt, contextSummary } = req.body ?? {};
      if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
        return res.status(400).json({ error: 'Vui lòng nhập yêu cầu cần hỗ trợ.' });
      }
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({
          error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra mục Settings > Secrets.',
        });
      }

      const fullInput = [
        taskType ? `Loại công việc: ${String(taskType).slice(0, 120)}` : '',
        contextSummary ? `Dữ liệu thực tế từ phần mềm:\n${String(contextSummary).slice(0, 6000)}` : '',
        `Yêu cầu của Giáo viên Tổng phụ trách:\n${prompt.trim().slice(0, 3000)}`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: fullInput,
        system_instruction: SYSTEM_INSTRUCTION,
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
      });

      const text = interaction.output_text?.trim();
      if (!text) {
        return res.status(502).json({ error: 'Không nhận được nội dung phản hồi từ mô hình AI.' });
      }

      return res.json({
        suggestion: text,
        disclaimer: 'Nội dung do AI đề xuất tham khảo — Giáo viên Tổng phụ trách cần kiểm tra và xác nhận trước khi sử dụng hoặc lưu chính thức.',
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Lỗi không xác định khi gọi dịch vụ AI.';
      console.error('AI assist error:', message);
      return res.status(500).json({
        error: `Không thể xử lý yêu cầu AI lúc này: ${message}`,
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
