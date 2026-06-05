import React, { useEffect, useRef, useState } from 'react';
import './Resume.css';
import { api } from '../api';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

function Resume({ data, loading, onSave }) {
  const portfolio = data.portfolios[0];
  const pdfRef = useRef(null);
  const [markdownContent, setMarkdownContent] = useState('');
  const [introduction, setIntroduction] = useState('');
  const [message, setMessage] = useState('');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    setMarkdownContent(portfolio?.markdownContent || '');
    setIntroduction(portfolio?.introduction || '');
  }, [portfolio]);

  const save = async () => {
    setMessage('');
    try {
      await api.savePortfolio(portfolio?.id, {
        title: portfolio?.title || `${data.me?.name || '나'}의 기술 포트폴리오`,
        introduction,
        markdownContent,
        isPublic: true,
      });
      setMessage('포트폴리오 저장 완료');
      await onSave();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const exportPdf = async () => {
    if (!pdfRef.current || exporting) return;
    setExporting(true);
    setMessage('');
    try {
      const canvas = await html2canvas(pdfRef.current, {
        scale: 2,
        backgroundColor: '#ffffff',
        useCORS: true,
      });
      const imageData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imageWidth = pageWidth;
      const imageHeight = (canvas.height * imageWidth) / canvas.width;

      let heightLeft = imageHeight;
      let position = 0;
      pdf.addImage(imageData, 'PNG', 0, position, imageWidth, imageHeight);
      heightLeft -= pageHeight;

      while (heightLeft > 0) {
        position -= pageHeight;
        pdf.addPage();
        pdf.addImage(imageData, 'PNG', 0, position, imageWidth, imageHeight);
        heightLeft -= pageHeight;
      }

      const safeName = (data.me?.name || 'portfolio').replace(/[\\/:*?"<>|]/g, '_');
      pdf.save(`${safeName}_portfolio.pdf`);
      setMessage('PDF 내보내기 완료');
    } catch (error) {
      setMessage(`PDF 내보내기 실패: ${error.message}`);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="resume-page">
      <div className="resume-action-bar">
        <div>
          <h2>포트폴리오 작성/수정</h2>
          <p>저장된 포트폴리오, 프로젝트, 기술 스택을 PDF 제출본으로 내보낼 수 있습니다.</p>
        </div>
        <button className="pdf-export-btn" type="button" onClick={exportPdf} disabled={exporting}>
          {exporting ? 'PDF 생성 중...' : 'PDF 내보내기'}
        </button>
      </div>

      <div className="resume-profile-card" ref={pdfRef}>
        <button className="add-info-btn" type="button">+</button>
        
        <div className="resume-header-flex">
          <div className="resume-avatar-box">👤</div>
          
            <div className="resume-details-grid">
              <div className="info-row">
                <span className="info-label">이름</span>
                <div className="info-content-blank">{data.me?.name || '로그인 필요'}</div>
              </div>
              <div className="info-row">
                <span className="info-label">이메일</span>
                <div className="info-content-blank">{data.me?.email || '-'}</div>
              </div>
              <div className="info-row">
                <span className="info-label">포트폴리오</span>
                <div className="info-tags-group">
                  <span className="tag-type">✓ {portfolio?.title || '새 포트폴리오'} ×</span>
                </div>
              </div>
              <div className="info-row">
                <span className="info-label">프로젝트</span>
                <div className="info-tags-group">
                  {data.projects.slice(0, 3).map((project) => <span className="tag-type" key={project.id}>✓ {project.title} ×</span>)}
                </div>
              </div>
            </div>
        </div>

        <div className="resume-bottom-section">
          <div className="bottom-info-block">
            <h3 className="section-title">자격증</h3>
            <div className="bottom-tags-container">
              <span className="tag-skill">✓ GitHub 협업 ×</span>
              <span className="tag-skill">✓ Docker 기초 배포 ×</span>
            </div>
          </div>
          
          <div className="bottom-info-block">
            <h3 className="section-title">업무 스택</h3>
            <div className="bottom-tags-container">
              {data.skills.map((skill) => <span className="tag-skill" key={skill.skillId}>✓ {skill.name} ×</span>)}
            </div>
          </div>
        </div>

        <div className="pdf-project-section">
          <h3 className="section-title">프로젝트 경험</h3>
          <div className="pdf-project-list">
            {data.projects.map((project) => (
              <div className="pdf-project-card" key={project.id}>
                <strong>{project.title}</strong>
                <span>{project.startDate || '-'} ~ {project.endDate || '-'}</span>
                <p>{project.description}</p>
                {project.githubUrl && <small>GitHub: {project.githubUrl}</small>}
                <div className="bottom-tags-container">
                  {(project.skills || []).map((skill) => (
                    <span className="tag-type" key={`${project.id}-${skill.skillId || skill.name}`}>✓ {skill.name} ×</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="pdf-markdown-preview">
          <h3 className="section-title">포트폴리오 본문</h3>
          <p className="pdf-introduction">{introduction || portfolio?.introduction || '자기소개 내용이 없습니다.'}</p>
          <div className="markdown-preview-box">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {markdownContent || portfolio?.markdownContent || 'Markdown 포트폴리오 내용을 입력하면 이 영역이 PDF에 포함됩니다.'}
            </ReactMarkdown>
          </div>
        </div>
      </div>

      <div className="intro-letter-card">
        <h3>자기소개서 / 포트폴리오 Markdown</h3>
        {loading && <p>데이터를 불러오는 중...</p>}
        {message && <p className="resume-message">{message}</p>}
        <textarea className="intro-textarea" placeholder="한 줄 자기소개를 입력하세요." value={introduction} onChange={(e) => setIntroduction(e.target.value)}></textarea>
        <textarea className="intro-textarea markdown-area" placeholder="Markdown 포트폴리오 내용을 입력하세요." value={markdownContent} onChange={(e) => setMarkdownContent(e.target.value)}></textarea>
        <button className="resume-save-btn" onClick={save}>포트폴리오 저장</button>
      </div>
    </div>
  );
}

export default Resume;
