import axios from 'axios';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { marked } from 'marked';
import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, Outlet, Route, BrowserRouter as Router, Routes, useNavigate, useParams } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import './App.css';

const API_BASE_URL = 'http://localhost:8080/api';
const api = axios.create({ baseURL: API_BASE_URL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

const unwrap = (response) => response.data.data;
const levelOptions = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'];
const emptyJob = { title: '', companyName: '', position: '', description: '', skills: [] };
const chartColors = ['#111827', '#374151', '#6b7280', '#9ca3af', '#d97706', '#0f766e', '#1d4ed8'];
const levelLabels = { BEGINNER: '초급', INTERMEDIATE: '중급', ADVANCED: '고급' };

function openExternalJob(url) {
  if (!url) return;
  const popup = window.open(url, '_blank', 'noopener,noreferrer');
  if (!popup) window.location.href = url;
}

function getStoredUser() {
  const raw = localStorage.getItem('authUser');
  return raw ? JSON.parse(raw) : null;
}

function App() {
  const [authUser, setAuthUser] = useState(getStoredUser);

  const login = (data) => {
    localStorage.setItem('accessToken', data.accessToken);
    const user = { userName: data.userName, role: data.role };
    localStorage.setItem('authUser', JSON.stringify(user));
    setAuthUser(user);
  };

  const logout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('authUser');
    setAuthUser(null);
  };

  return (
    <Router>
      <Routes>
        <Route path="/login" element={<LoginPage onLogin={login} />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/" element={<ProtectedRoute authUser={authUser}><Layout authUser={authUser} onLogout={logout} /></ProtectedRoute>}>
          <Route index element={<DashboardPage />} />
          <Route path="portfolio/edit" element={<PortfolioEditorPage />} />
          <Route path="portfolio/:id" element={<PortfolioDetailPage />} />
          <Route path="projects" element={<ProjectListPage />} />
          <Route path="projects/new" element={<ProjectFormPage />} />
          <Route path="projects/:id/edit" element={<ProjectFormPage />} />
          <Route path="skills" element={<SkillManagePage />} />
          <Route path="jobs" element={<JobListPage />} />
          <Route path="jobs/:id" element={<JobDetailPage />} />
          <Route path="admin/jobs" element={<AdminRoute authUser={authUser}><AdminJobManagePage /></AdminRoute>} />
          <Route path="admin/users" element={<AdminRoute authUser={authUser}><AdminUserManagePage /></AdminRoute>} />
        </Route>
      </Routes>
    </Router>
  );
}

function ProtectedRoute({ authUser, children }) {
  if (!authUser || !localStorage.getItem('accessToken')) return <Navigate to="/login" replace />;
  return children;
}

function AdminRoute({ authUser, children }) {
  if (authUser?.role !== 'ADMIN') return <AccessDenied />;
  return children;
}

function Layout({ authUser, onLogout }) {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="brand" to="/">
          <span className="brand-mark">PM</span>
          <span>Portfolio Match</span>
        </Link>
        <nav>
          <Link to="/">대시보드</Link>
          <Link to="/portfolio/edit">포트폴리오</Link>
          <Link to="/projects">프로젝트</Link>
          <Link to="/skills">기술 스택</Link>
          <Link to="/jobs">채용공고</Link>
          {authUser?.role === 'ADMIN' && <Link to="/admin/jobs">관리자 공고</Link>}
          {authUser?.role === 'ADMIN' && <Link to="/admin/users">사용자 관리</Link>}
        </nav>
      </aside>
      <main className="content">
        <header className="topbar">
          <div>
            <strong>{authUser?.userName}</strong>
            <span className="muted"> / {authUser?.role}</span>
          </div>
          <button className="ghost-button" onClick={onLogout}>로그아웃</button>
        </header>
        <Outlet />
      </main>
    </div>
  );
}

function LoginPage({ onLogin }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: 'user@test.com', password: 'user1234' });
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const data = unwrap(await api.post('/auth/login', form));
      onLogin(data);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || '로그인에 실패했습니다.');
    }
  };

  return (
    <AuthFrame title="기술 역량 포트폴리오" subtitle="포트폴리오와 채용공고 매칭률을 한 곳에서 관리합니다.">
      <form onSubmit={submit} className="auth-card">
        <h2>로그인</h2>
        {error && <p className="error">{error}</p>}
        <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="이메일" />
        <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="비밀번호" />
        <button>로그인</button>
        <p className="muted">테스트 계정: user@test.com / user1234</p>
        <Link to="/signup">회원가입하기</Link>
      </form>
    </AuthFrame>
  );
}

function SignupPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [message, setMessage] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/auth/signup', form);
      navigate('/login');
    } catch (err) {
      setMessage(err.response?.data?.error || '회원가입에 실패했습니다.');
    }
  };

  return (
    <AuthFrame title="새 포트폴리오 시작" subtitle="가입 후 내 기술 스택과 프로젝트 경험을 등록하세요.">
      <form onSubmit={submit} className="auth-card">
        <h2>회원가입</h2>
        {message && <p className="error">{message}</p>}
        <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="이름" />
        <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="이메일" />
        <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="비밀번호" />
        <button>가입하기</button>
        <Link to="/login">로그인으로 돌아가기</Link>
      </form>
    </AuthFrame>
  );
}

function AuthFrame({ title, subtitle, children }) {
  return (
    <div className="auth-page">
      <section className="auth-hero">
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </section>
      {children}
    </div>
  );
}

function DashboardPage() {
  const [me, setMe] = useState(null);
  const [skills, setSkills] = useState([]);
  const [matches, setMatches] = useState([]);
  const [portfolio, setPortfolio] = useState(null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadMessage, setLoadMessage] = useState('');

  useEffect(() => {
    let alive = true;
    async function loadDashboard() {
      setLoading(true);
      setLoadMessage('');
      const results = await Promise.allSettled([
        api.get('/users/me').then(unwrap),
        api.get('/users/me/skills').then(unwrap),
        api.get('/jobs/matches').then(unwrap),
        api.get('/portfolios/me').then(unwrap),
        api.get('/projects/me').then(unwrap),
      ]);
      if (!alive) return;
      const [meResult, skillResult, matchResult, portfolioResult, projectResult] = results;
      if (meResult.status === 'fulfilled') setMe(meResult.value);
      if (skillResult.status === 'fulfilled') setSkills(skillResult.value);
      if (matchResult.status === 'fulfilled') setMatches(matchResult.value);
      if (portfolioResult.status === 'fulfilled') setPortfolio(portfolioResult.value[0] || null);
      if (projectResult.status === 'fulfilled') setProjects(projectResult.value);

      if (results.some((result) => result.status === 'rejected')) {
        setLoadMessage('일부 데이터가 아직 준비되지 않았습니다. 로그인 상태와 백엔드 실행 상태를 확인한 뒤 다시 불러옵니다.');
      }
      setLoading(false);
    }
    loadDashboard();
    return () => {
      alive = false;
    };
  }, []);

  const categoryData = Object.values(skills.reduce((acc, skill) => {
    acc[skill.category] = acc[skill.category] || { name: skill.category, value: 0 };
    acc[skill.category].value += 1;
    return acc;
  }, {}));
  const topMatches = matches.slice(0, 6);
  const levelData = levelOptions.map((level) => ({
    name: levelLabels[level],
    value: skills.filter((skill) => skill.level === level).length,
  }));
  const missingFocus = Object.entries(matches.flatMap((match) => match.missingSkills || []).reduce((acc, skill) => {
    acc[skill] = (acc[skill] || 0) + 1;
    return acc;
  }, {})).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const portfolioScoreItems = [
    Boolean(portfolio?.title),
    Boolean(portfolio?.markdownContent && portfolio.markdownContent.length > 40),
    projects.length >= 3,
    skills.length >= 6,
    matches.some((match) => match.matchRate >= 80),
  ];
  const portfolioScore = Math.round((portfolioScoreItems.filter(Boolean).length / portfolioScoreItems.length) * 100);

  return (
    <Page title={`${me?.name || ''}님의 대시보드`} action={<Link className="button" to="/portfolio/edit">포트폴리오 작성/수정</Link>}>
      {loading && <div className="notice">대시보드 데이터를 불러오는 중입니다...</div>}
      {loadMessage && <div className="notice warning">{loadMessage}</div>}
      <div className="stats-grid">
        <StatCard label="보유 기술" value={`${skills.length}개`} />
        <StatCard label="채용공고" value={`${matches.length}개`} />
        <StatCard label="최고 매칭률" value={`${matches[0]?.matchRate || 0}%`} />
        <StatCard label="포트폴리오 완성도" value={`${portfolioScore}%`} />
      </div>
      <Card>
        <div className="insight-header">
          <div>
            <span className="eyebrow dark">Next Action</span>
            <h2>이번 주 보완하면 좋은 기술</h2>
            <p className="muted">채용공고에서 반복해서 부족하다고 나온 기술을 우선순위로 모았습니다.</p>
          </div>
          <Link className="outline-button" to="/skills">기술 스택 보완하기</Link>
        </div>
        <div className="focus-grid">
          {missingFocus.map(([skill, count]) => (
            <div className="focus-card" key={skill}>
              <strong>{skill}</strong>
              <span>{count}개 공고에서 요구</span>
            </div>
          ))}
        </div>
      </Card>
      <div className="grid two">
        <Card title="기술 카테고리 분포">
          <div className="chart-with-legend">
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie dataKey="value" data={categoryData} outerRadius={84}>
                  {categoryData.map((_, index) => <Cell key={index} fill={chartColors[index % chartColors.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="legend-list">
              {categoryData.map((item, index) => (
                <div className="legend-row" key={item.name}>
                  <span className="legend-dot" style={{ background: chartColors[index % chartColors.length] }} />
                  <span>{item.name}</span>
                  <span className="legend-line" />
                  <strong>{item.value}개</strong>
                </div>
              ))}
            </div>
          </div>
        </Card>
        <Card title="매칭률 상위 공고">
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={topMatches} layout="vertical" margin={{ left: 24, right: 36 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" domain={[0, 100]} />
              <YAxis type="category" dataKey="jobTitle" width={140} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="matchRate" fill="#111827" radius={[0, 8, 8, 0]}>
                <LabelList dataKey="matchRate" position="insideRight" fill="#ffffff" fontWeight={800} formatter={(value) => `${value}%`} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>
      <div className="grid two">
        <Card title="기술 수준 요약">
          <div className="level-bars">
            {levelData.map((level) => (
              <div className="level-row" key={level.name}>
                <span>{level.name}</span>
                <div className="level-track"><span style={{ width: `${skills.length ? (level.value / skills.length) * 100 : 0}%` }} /></div>
                <strong>{level.value}개</strong>
              </div>
            ))}
          </div>
        </Card>
        <Card title="최근 프로젝트">
          <div className="mini-project-list">
            {projects.slice(0, 3).map((project) => (
              <div className="mini-project" key={project.id}>
                <strong>{project.title}</strong>
                <span>{project.startDate} ~ {project.endDate}</span>
                <SkillBadges skills={project.skills.slice(0, 4)} />
              </div>
            ))}
          </div>
        </Card>
      </div>
      <Card title="빠른 이동">
        <div className="quick-links">
          {portfolio && <Link className="outline-button" to={`/portfolio/${portfolio.id}`}>포트폴리오 보기</Link>}
          <Link className="outline-button" to="/projects">프로젝트 관리</Link>
          <Link className="outline-button" to="/skills">기술 스택 관리</Link>
          <Link className="outline-button" to="/jobs">채용공고 매칭 보기</Link>
        </div>
      </Card>
    </Page>
  );
}

function PortfolioEditorPage() {
  const navigate = useNavigate();
  const [portfolioId, setPortfolioId] = useState(null);
  const [form, setForm] = useState({ title: '', introduction: '', markdownContent: '', isPublic: true });

  useEffect(() => {
    api.get('/portfolios/me').then(unwrap).then((items) => {
      if (items[0]) {
        setPortfolioId(items[0].id);
        setForm(items[0]);
      }
    });
  }, []);

  const save = async () => {
    const payload = {
      title: form.title,
      introduction: form.introduction,
      markdownContent: form.markdownContent,
      isPublic: form.isPublic,
    };
    const saved = unwrap(portfolioId ? await api.put(`/portfolios/${portfolioId}`, payload) : await api.post('/portfolios', payload));
    navigate(`/portfolio/${saved.id}`);
  };

  return (
    <Page title="Markdown 포트폴리오 에디터" action={<button onClick={save}>저장</button>}>
      <div className="grid two editor-grid">
        <Card title="작성">
          <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="포트폴리오 제목" />
          <textarea value={form.introduction || ''} onChange={(e) => setForm({ ...form, introduction: e.target.value })} placeholder="자기소개" rows="4" />
          <textarea className="markdown-input" value={form.markdownContent || ''} onChange={(e) => setForm({ ...form, markdownContent: e.target.value })} placeholder="Markdown 내용을 입력하세요" />
          <label className="checkbox"><input type="checkbox" checked={form.isPublic} onChange={(e) => setForm({ ...form, isPublic: e.target.checked })} /> 공개 포트폴리오</label>
        </Card>
        <Card title="미리보기">
          <h2>{form.title || '제목 미리보기'}</h2>
          <p>{form.introduction}</p>
          <Markdown content={form.markdownContent} />
        </Card>
      </div>
    </Page>
  );
}

function PortfolioDetailPage() {
  const { id } = useParams();
  const [portfolio, setPortfolio] = useState(null);
  const [projects, setProjects] = useState([]);

  useEffect(() => {
    api.get(`/portfolios/${id}`).then(unwrap).then(setPortfolio);
    api.get('/projects/me').then(unwrap).then(setProjects);
  }, [id]);

  const exportPdf = async () => {
    const element = document.getElementById('portfolio-pdf');
    const canvas = await html2canvas(element, { scale: 2 });
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const width = pdf.internal.pageSize.getWidth();
    const height = (canvas.height * width) / canvas.width;
    pdf.addImage(imgData, 'PNG', 0, 0, width, height);
    pdf.save('portfolio.pdf');
  };

  if (!portfolio) return <Page title="포트폴리오"><Card>불러오는 중...</Card></Page>;

  return (
    <Page title="포트폴리오 상세" action={<button onClick={exportPdf}>PDF 내보내기</button>}>
      <article id="portfolio-pdf" className="portfolio-paper">
        <h1>{portfolio.title}</h1>
        <p className="lead">{portfolio.introduction}</p>
        <Markdown content={portfolio.markdownContent} />
        <h2>프로젝트 경험</h2>
        {projects.map((project) => (
          <div className="project-block" key={project.id}>
            <h3>{project.title}</h3>
            <p>{project.description}</p>
            <p><strong>역할:</strong> {project.roleDescription}</p>
            <p><strong>GitHub:</strong> {project.githubUrl || '-'}</p>
            <SkillBadges skills={project.skills} />
          </div>
        ))}
      </article>
    </Page>
  );
}

function ProjectListPage() {
  const [projects, setProjects] = useState([]);
  const load = () => api.get('/projects/me').then(unwrap).then(setProjects);
  useEffect(() => {
    load();
  }, []);

  const remove = async (id) => {
    if (!confirm('프로젝트를 삭제할까요?')) return;
    await api.delete(`/projects/${id}`);
    load();
  };

  return (
    <Page title="프로젝트 경험" action={<Link className="button" to="/projects/new">프로젝트 등록</Link>}>
      <div className="card-list">
        {projects.map((project) => (
          <Card key={project.id}>
            <div className="row-between">
              <div>
                <h3>{project.title}</h3>
                <p>{project.description}</p>
                <p className="muted">{project.startDate} ~ {project.endDate}</p>
                <SkillBadges skills={project.skills} />
              </div>
              <div className="actions">
                <Link className="outline-button" to={`/projects/${project.id}/edit`}>수정</Link>
                <button className="danger-button" onClick={() => remove(project.id)}>삭제</button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </Page>
  );
}

function ProjectFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [skills, setSkills] = useState([]);
  const [portfolios, setPortfolios] = useState([]);
  const [form, setForm] = useState({ title: '', description: '', roleDescription: '', startDate: '', endDate: '', githubUrl: '', deployUrl: '', portfolioId: '', skillIds: [] });

  useEffect(() => {
    api.get('/skills').then(unwrap).then(setSkills);
    api.get('/portfolios/me').then(unwrap).then(setPortfolios);
    if (id) {
      api.get(`/projects/${id}`).then(unwrap).then((project) => setForm({ ...project, portfolioId: project.portfolioId || '', skillIds: project.skills.map((skill) => skill.id) }));
    }
  }, [id]);

  const toggleSkill = (skillId) => {
    const skillIds = form.skillIds.includes(skillId) ? form.skillIds.filter((id) => id !== skillId) : [...form.skillIds, skillId];
    setForm({ ...form, skillIds });
  };

  const save = async (e) => {
    e.preventDefault();
    const payload = { ...form, portfolioId: form.portfolioId || null };
    if (id) await api.put(`/projects/${id}`, payload);
    else await api.post('/projects', payload);
    navigate('/projects');
  };

  return (
    <Page title={id ? '프로젝트 수정' : '프로젝트 등록'}>
      <form className="card form-card" onSubmit={save}>
        <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="프로젝트명" />
        <textarea value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="설명" />
        <textarea value={form.roleDescription || ''} onChange={(e) => setForm({ ...form, roleDescription: e.target.value })} placeholder="담당 역할" />
        <div className="grid two compact">
          <input type="date" value={form.startDate || ''} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
          <input type="date" value={form.endDate || ''} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
        </div>
        <input value={form.githubUrl || ''} onChange={(e) => setForm({ ...form, githubUrl: e.target.value })} placeholder="GitHub 링크" />
        <input value={form.deployUrl || ''} onChange={(e) => setForm({ ...form, deployUrl: e.target.value })} placeholder="배포 링크" />
        <select value={form.portfolioId || ''} onChange={(e) => setForm({ ...form, portfolioId: e.target.value })}>
          <option value="">포트폴리오 연결 안 함</option>
          {portfolios.map((portfolio) => <option key={portfolio.id} value={portfolio.id}>{portfolio.title}</option>)}
        </select>
        <div className="chip-panel">
          {skills.map((skill) => (
            <button type="button" key={skill.id} className={form.skillIds.includes(skill.id) ? 'chip selected' : 'chip'} onClick={() => toggleSkill(skill.id)}>
              {skill.name}
            </button>
          ))}
        </div>
        <button>저장</button>
      </form>
    </Page>
  );
}

function SkillManagePage() {
  const [skills, setSkills] = useState([]);
  const [mySkills, setMySkills] = useState([]);
  const [selected, setSelected] = useState({ skillId: '', level: 'BEGINNER' });

  const load = () => {
    api.get('/skills').then(unwrap).then(setSkills);
    api.get('/users/me/skills').then(unwrap).then(setMySkills);
  };
  useEffect(() => {
    load();
  }, []);

  const add = async () => {
    if (!selected.skillId) return;
    await api.post('/users/me/skills', selected);
    setSelected({ skillId: '', level: 'BEGINNER' });
    load();
  };

  const remove = async (skillId) => {
    await api.delete(`/users/me/skills/${skillId}`);
    load();
  };
  const groupedSkills = mySkills.reduce((acc, skill) => {
    acc[skill.category] = acc[skill.category] || [];
    acc[skill.category].push(skill);
    return acc;
  }, {});
  const levelSummary = levelOptions.map((level) => ({
    level,
    count: mySkills.filter((skill) => skill.level === level).length,
  }));

  return (
    <Page title="기술 스택 관리">
      <div className="stats-grid compact-stats">
        {levelSummary.map((item) => (
          <StatCard key={item.level} label={`${levelLabels[item.level]} 기술`} value={`${item.count}개`} />
        ))}
      </div>
      <div className="grid two">
        <Card title="기술 추가">
          <select value={selected.skillId} onChange={(e) => setSelected({ ...selected, skillId: Number(e.target.value) })}>
            <option value="">기술 선택</option>
            {skills.map((skill) => <option key={skill.id} value={skill.id}>{skill.name} / {skill.category}</option>)}
          </select>
          <select value={selected.level} onChange={(e) => setSelected({ ...selected, level: e.target.value })}>
            {levelOptions.map((level) => <option key={level}>{level}</option>)}
          </select>
          <button onClick={add}>추가</button>
        </Card>
        <Card title="내 기술 스택">
          <div className="category-stack">
            {Object.entries(groupedSkills).map(([category, categorySkills]) => (
              <div className="category-block" key={category}>
                <div className="category-title">
                  <strong>{category}</strong>
                  <span>{categorySkills.length}개</span>
                </div>
                <div className="stack-list">
                  {categorySkills.map((skill) => (
                    <div className="stack-item" key={skill.skillId}>
                      <span>{skill.name} <small>{levelLabels[skill.level]} / {skill.level}</small></span>
                      <button className="danger-button" onClick={() => remove(skill.skillId)}>삭제</button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </Page>
  );
}

function JobListPage() {
  const [jobs, setJobs] = useState([]);
  const [matches, setMatches] = useState([]);
  const [query, setQuery] = useState('');
  const [tier, setTier] = useState('ALL');
  const [source, setSource] = useState('ALL');
  useEffect(() => {
    api.get('/jobs').then(unwrap).then(setJobs);
    api.get('/jobs/matches').then(unwrap).then(setMatches);
  }, []);
  const matchMap = Object.fromEntries(matches.map((match) => [match.jobPostId, match]));
  const filteredJobs = jobs
    .filter((job) => {
      const match = matchMap[job.id];
      const target = `${job.title} ${job.companyName} ${job.position} ${job.skills.map((skill) => skill.name).join(' ')}`.toLowerCase();
      const queryMatched = target.includes(query.toLowerCase());
      const rate = match?.matchRate || 0;
      const tierMatched = tier === 'ALL' || (tier === 'HIGH' && rate >= 80) || (tier === 'MID' && rate >= 50 && rate < 80) || (tier === 'LOW' && rate < 50);
      const sourceMatched = source === 'ALL' || (source === 'JOBKOREA' && job.sourceName === 'JobKorea') || (source === 'MANUAL' && !job.sourceName);
      return queryMatched && tierMatched && sourceMatched;
    })
    .sort((a, b) => (matchMap[b.id]?.matchRate || 0) - (matchMap[a.id]?.matchRate || 0));

  return (
    <Page title="채용공고 매칭">
      <Card>
        <div className="filter-row">
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="회사, 직무, 기술로 검색" />
          <select value={tier} onChange={(e) => setTier(e.target.value)}>
            <option value="ALL">전체 매칭률</option>
            <option value="HIGH">80% 이상</option>
            <option value="MID">50~79%</option>
            <option value="LOW">50% 미만</option>
          </select>
          <select value={source} onChange={(e) => setSource(e.target.value)}>
            <option value="ALL">전체 출처</option>
            <option value="JOBKOREA">잡코리아 수집</option>
            <option value="MANUAL">직접 등록</option>
          </select>
        </div>
      </Card>
      <div className="card-list">
        {filteredJobs.map((job) => (
          <Card key={job.id}>
            <div className="row-between">
              <div>
                <div className="job-title-line">
                  <h3>{job.title}</h3>
                  {job.sourceName && <span className="source-pill">{job.sourceName}</span>}
                </div>
                <p>{job.companyName} / {job.position}</p>
                {job.crawledAt && <p className="source-note">최근 수집: {job.crawledAt.slice(0, 16).replace('T', ' ')}</p>}
                <SkillBadges skills={job.skills.map((skill) => ({ ...skill, id: skill.skillId }))} />
                {matchMap[job.id]?.missingSkills?.length > 0 && (
                  <p className="missing-line">부족: {matchMap[job.id].missingSkills.join(', ')}</p>
                )}
              </div>
              <div className="match-summary">
                <strong>{matchMap[job.id]?.matchRate || 0}%</strong>
                <Link className="outline-button" to={`/jobs/${job.id}`}>상세 보기</Link>
                {job.sourceUrl && <ExternalJobLink url={job.sourceUrl}>원문 공고</ExternalJobLink>}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </Page>
  );
}

function JobDetailPage() {
  const { id } = useParams();
  const [job, setJob] = useState(null);
  const [match, setMatch] = useState(null);

  useEffect(() => {
    api.get(`/jobs/${id}`).then(unwrap).then(setJob);
    api.get(`/jobs/${id}/match`).then(unwrap).then(setMatch);
  }, [id]);

  if (!job || !match) return <Page title="채용공고"><Card>불러오는 중...</Card></Page>;

  return (
    <Page title={job.title}>
      <div className="grid two">
        <Card title="공고 정보">
          {job.sourceName && <span className="source-pill">{job.sourceName} 수집 공고</span>}
          <h3>{job.companyName}</h3>
          <p>{job.position}</p>
          {job.sourceUrl && <p><ExternalJobLink url={job.sourceUrl}>잡코리아 원문 공고 열기</ExternalJobLink></p>}
          {job.crawledAt && <p className="source-note">수집 시각: {job.crawledAt.slice(0, 16).replace('T', ' ')}</p>}
          <p>{job.description}</p>
          <SkillBadges skills={job.skills.map((skill) => ({ ...skill, id: skill.skillId }))} />
        </Card>
        <Card title="내 매칭 결과">
          <div className="big-rate">{match.matchRate}%</div>
          <h4>일치 기술</h4>
          <BadgeList items={match.matchedSkills} tone="dark" />
          <h4>부족 기술</h4>
          <BadgeList items={match.missingSkills} tone="light" />
        </Card>
      </div>
    </Page>
  );
}

function AdminJobManagePage() {
  const [jobs, setJobs] = useState([]);
  const [skills, setSkills] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyJob);
  const [crawlKeyword, setCrawlKeyword] = useState('개발자');
  const [crawlLimit, setCrawlLimit] = useState(12);
  const [crawlStatus, setCrawlStatus] = useState('');
  const [isCrawling, setIsCrawling] = useState(false);

  const load = () => {
    api.get('/jobs').then(unwrap).then(setJobs);
    api.get('/skills').then(unwrap).then(setSkills);
  };
  useEffect(() => {
    load();
  }, []);

  const toggleSkill = (skillId) => {
    const exists = form.skills.some((item) => item.skillId === skillId);
    const next = exists ? form.skills.filter((item) => item.skillId !== skillId) : [...form.skills, { skillId, requiredLevel: 'BEGINNER' }];
    setForm({ ...form, skills: next });
  };

  const save = async (e) => {
    e.preventDefault();
    if (editingId) await api.put(`/admin/jobs/${editingId}`, form);
    else await api.post('/admin/jobs', form);
    setEditingId(null);
    setForm(emptyJob);
    load();
  };

  const edit = (job) => {
    setEditingId(job.id);
    setForm({ ...job, skills: job.skills.map((skill) => ({ skillId: skill.skillId, requiredLevel: skill.requiredLevel })) });
  };

  const remove = async (id) => {
    if (!confirm('채용공고를 삭제할까요?')) return;
    await api.delete(`/admin/jobs/${id}`);
    load();
  };

  const crawlJobKorea = async () => {
    setIsCrawling(true);
    setCrawlStatus('잡코리아 개발자 공고를 수집하는 중입니다...');
    try {
      const data = unwrap(await api.post('/admin/jobs/crawl/jobkorea', null, {
        params: { keyword: crawlKeyword, limit: crawlLimit },
      }));
      setCrawlStatus(`${data.sourceName}에서 ${data.savedCount}개 공고를 저장했습니다. 수집 시각: ${data.crawledAt.slice(0, 16).replace('T', ' ')}`);
      load();
    } catch (err) {
      setCrawlStatus(err.response?.data?.error || '잡코리아 공고 수집에 실패했습니다.');
    } finally {
      setIsCrawling(false);
    }
  };

  return (
    <Page title="관리자 채용공고 관리">
      <div className="grid two">
        <form className="card form-card" onSubmit={save}>
          <h3>{editingId ? '공고 수정' : '공고 등록'}</h3>
          <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="공고명" />
          <input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} placeholder="회사명" />
          <input value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} placeholder="직무" />
          <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="설명" />
          <div className="chip-panel">
            {skills.map((skill) => (
              <button type="button" key={skill.id} className={form.skills.some((item) => item.skillId === skill.id) ? 'chip selected' : 'chip'} onClick={() => toggleSkill(skill.id)}>
                {skill.name}
              </button>
            ))}
          </div>
          <button>{editingId ? '수정 저장' : '등록'}</button>
        </form>
        <div className="stacked-panel">
          <Card title="잡코리아 개발자 공고 수집">
            <p className="muted">검색어와 개수를 지정하면 잡코리아 검색 결과를 읽어 DB에 저장하고, 기존 매칭률 계산 대상에 바로 포함합니다.</p>
            <div className="crawler-form">
              <input value={crawlKeyword} onChange={(e) => setCrawlKeyword(e.target.value)} placeholder="검색어" />
              <input type="number" min="1" max="30" value={crawlLimit} onChange={(e) => setCrawlLimit(Number(e.target.value))} />
              <button type="button" onClick={crawlJobKorea} disabled={isCrawling}>{isCrawling ? '수집 중...' : '잡코리아 수집'}</button>
            </div>
            {crawlStatus && <p className={crawlStatus.includes('실패') ? 'error' : 'success-note'}>{crawlStatus}</p>}
          </Card>
          <Card title="공고 목록">
          <div className="stack-list">
            {jobs.map((job) => (
              <div className="stack-item" key={job.id}>
                <span>{job.title} <small>{job.companyName}{job.sourceName ? ` · ${job.sourceName}` : ''}</small></span>
                <div className="actions">
                  <button className="outline-button" onClick={() => edit(job)}>수정</button>
                  <button className="danger-button" onClick={() => remove(job.id)}>삭제</button>
                </div>
              </div>
            ))}
          </div>
          </Card>
        </div>
      </div>
    </Page>
  );
}

function AdminUserManagePage() {
  const [users, setUsers] = useState([]);
  useEffect(() => {
    api.get('/admin/users').then(unwrap).then(setUsers);
  }, []);
  return (
    <Page title="관리자 사용자 목록">
      <Card>
        <table>
          <thead><tr><th>ID</th><th>이메일</th><th>이름</th><th>권한</th><th>가입일</th></tr></thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}><td>{user.id}</td><td>{user.email}</td><td>{user.name}</td><td>{user.role}</td><td>{user.createdAt?.slice(0, 10)}</td></tr>
            ))}
          </tbody>
        </table>
      </Card>
    </Page>
  );
}

function Page({ title, action, children }) {
  return (
    <section className="page">
      <div className="page-header">
        <h1>{title}</h1>
        {action}
      </div>
      {children}
    </section>
  );
}

function Card({ title, children }) {
  return (
    <section className="card">
      {title && <h2>{title}</h2>}
      {children}
    </section>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="stat-card">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function Markdown({ content }) {
  const html = useMemo(() => marked.parse(content || ''), [content]);
  return <div className="markdown-body" dangerouslySetInnerHTML={{ __html: html }} />;
}

function SkillBadges({ skills = [] }) {
  return <div className="badges">{skills.map((skill) => <span className="badge" key={skill.id || skill.skillId}>{skill.name}</span>)}</div>;
}

function BadgeList({ items, tone }) {
  return <div className="badges">{items.map((item) => <span className={`badge ${tone}`} key={item}>{item}</span>)}</div>;
}

function ExternalJobLink({ url, children }) {
  return (
    <a
      className="ghost-link"
      href={url}
      target="_blank"
      rel="noreferrer"
      onClick={(event) => {
        event.preventDefault();
        openExternalJob(url);
      }}
    >
      {children}
    </a>
  );
}

function AccessDenied() {
  return (
    <Page title="접근 거부">
      <Card>
        <p>ADMIN 권한이 필요한 페이지입니다.</p>
        <Link className="button" to="/">대시보드로 이동</Link>
      </Card>
    </Page>
  );
}

export default App;
