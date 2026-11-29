"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownToLine, ArrowRight, ArrowUpRight, Check, CheckCircle2,
  CircleHelp, Clock3, Code2, Copy, ExternalLink, FileCode2,
  Filter, GitBranch, Github, MessageSquare, Search, Send,
  ShieldCheck, Sparkles, Terminal, X
} from "lucide-react";
import type { Challenge, DiscussionComment, EvaluationReport, Submission } from "@/lib/types";

type SubmissionSummary = Pick<Submission, "id" | "author" | "title" | "status" | "checks" | "createdAt">;

const initialCode = `diff --git a/services/evaluator/src/patchforge_evaluator/manifest.py b/services/evaluator/src/patchforge_evaluator/manifest.py
index 95756b7..d9c2f10 100644
--- a/services/evaluator/src/patchforge_evaluator/manifest.py
+++ b/services/evaluator/src/patchforge_evaluator/manifest.py
@@ -37,2 +37,2 @@ def validate_manifest(data: Any) -> dict[str, Any]:
-    if data["schemaVersion"] != 1:
+    if isinstance(data["schemaVersion"], bool) or not isinstance(data["schemaVersion"], int) or data["schemaVersion"] != 1:
         raise ManifestError("schemaVersion must be 1")
`;

function initials(name: string) {
  return name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase();
}

export default function Workbench() {
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [comments, setComments] = useState<DiscussionComment[]>([]);
  const [submissions, setSubmissions] = useState<SubmissionSummary[]>([]);
  const [query, setQuery] = useState("");
  const [language, setLanguage] = useState("All languages");
  const [difficulty, setDifficulty] = useState("All levels");
  const [activeTab, setActiveTab] = useState<"overview" | "workspace" | "discussion">("overview");
  const [patch, setPatch] = useState(initialCode);
  const [submissionTitle, setSubmissionTitle] = useState("Reject boolean challenge schema versions");
  const [author, setAuthor] = useState("Guest engineer");
  const [commentDraft, setCommentDraft] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [showSubmit, setShowSubmit] = useState(false);
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);
  const [evaluationReport, setEvaluationReport] = useState<EvaluationReport | null>(null);
  const [runningEvaluation, setRunningEvaluation] = useState(false);

  const selected = challenges.find((challenge) => challenge.id === selectedId) ?? challenges[0];
  const selectedChallengeId = selected?.id;

  useEffect(() => {
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (language !== "All languages") params.set("language", language);
    if (difficulty !== "All levels") params.set("difficulty", difficulty);
    fetch(`/api/challenges?${params.toString()}`)
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load challenges");
        return response.json();
      })
      .then((data: { challenges: Challenge[] }) => {
        setChallenges(data.challenges);
        setSelectedId((current) => data.challenges.some((item) => item.id === current) ? current : data.challenges[0]?.id ?? "");
      })
      .catch(() => setNotice("Could not connect to the challenge API. Start the app with npm run dev."));
  }, [query, language, difficulty]);

  useEffect(() => {
    if (!selectedChallengeId) return;
    fetch(`/api/challenges/${selectedChallengeId}`)
      .then((response) => response.json())
      .then((data: { submissions?: SubmissionSummary[] }) => setSubmissions(data.submissions ?? []))
      .catch(() => setSubmissions([]));
    fetch(`/api/challenges/${selectedChallengeId}/discussion`)
      .then((response) => response.json())
      .then((data: { comments?: DiscussionComment[] }) => setComments(data.comments ?? []))
      .catch(() => setComments([]));
  }, [selectedChallengeId]);

  const stats = useMemo(() => ({
    challenges: challenges.length,
    submissions: submissions.length,
    discussions: comments.length
  }), [challenges.length, submissions.length, comments.length]);

  async function submitPatch() {
    if (!selected) return;
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch(`/api/challenges/${selected.id}/submissions`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ author, title: submissionTitle, patch })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Submission failed.");
      setNotice(data.notice);
      setSubmissions((current) => [data.submission, ...current]);
      setSelectedSubmission(data.submission);
      setEvaluationReport(null);
      setShowSubmit(false);
      setActiveTab("workspace");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Submission failed.");
    } finally {
      setBusy(false);
    }
  }

  async function runTests() {
    if (!selectedSubmission) return;
    setRunningEvaluation(true);
    setEvaluationReport(null);
    setNotice("");
    try {
      const response = await fetch(`/api/submissions/${selectedSubmission.id}/evaluate`, { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Evaluation could not be started.");
      setEvaluationReport(data.evaluation);
      setNotice(data.evaluation.status === "passed" ? "All configured tests passed in the isolated runner." : `Evaluation finished: ${data.evaluation.status}.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Evaluation could not be completed.");
    } finally {
      setRunningEvaluation(false);
    }
  }

  async function postComment() {
    if (!selected || commentDraft.trim().length < 2) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/challenges/${selected.id}/discussion`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ author, body: commentDraft })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Comment could not be posted.");
      setComments((current) => [...current, data.comment]);
      setCommentDraft("");
      setNotice("Your comment was added to the discussion.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Comment could not be posted.");
    } finally {
      setBusy(false);
    }
  }

  function copyText(value: string) {
    void navigator.clipboard.writeText(value).then(() => setNotice("Copied to clipboard."));
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="PatchForge home">
          <span className="brand-mark"><Code2 size={19} strokeWidth={2.4} /></span>
          <span>patch<span className="brand-light">forge</span></span>
          <span className="brand-beta">BETA</span>
        </a>
        <nav className="top-nav" aria-label="Main navigation">
          <a className="nav-active" href="#challenges">Explore tasks</a>
          <a href="#workspace" onClick={() => setActiveTab("workspace")}>Workspace</a>
          <a href="#discussion" onClick={() => setActiveTab("discussion")}>Discussions</a>
        </nav>
        <div className="top-actions">
          <span className="status-indicator"><i /> All systems operational</span>
          <button className="avatar-button" title="Current profile">{initials(author)}</button>
        </div>
      </header>

      <div className="page-wrap">
        <section className="welcome-row">
          <div>
            <div className="eyebrow"><Sparkles size={13} /> ENGINEERING WORKBENCH</div>
            <h1>Build. Break. <span>Fix.</span> Prove it.</h1>
            <p className="welcome-copy">Real engineering challenges. Reproducible workflows. Evidence-backed solutions.</p>
          </div>
          <a className="github-link" href="https://github.com/toe-dot-tech/Roxto" target="_blank" rel="noreferrer">
            <Github size={17} /> View repository <ExternalLink size={13} />
          </a>
        </section>

        <section className="metrics-row" aria-label="Workbench overview">
          <div className="metric-card"><span className="metric-icon violet"><FileCode2 size={17} /></span><div><strong>{stats.challenges.toString().padStart(2, "0")}</strong><small>Available challenges</small></div></div>
          <div className="metric-card"><span className="metric-icon blue"><GitBranch size={17} /></span><div><strong>{stats.submissions.toString().padStart(2, "0")}</strong><small>Your submissions</small></div></div>
          <div className="metric-card"><span className="metric-icon green"><MessageSquare size={17} /></span><div><strong>{stats.discussions.toString().padStart(2, "0")}</strong><small>Discussion messages</small></div></div>
          <div className="metric-note"><ShieldCheck size={17} /><span>Safe by default</span><small>Untrusted patches are never executed by the API.</small></div>
        </section>

        {notice && <div className="notice" role="status"><CircleHelp size={16} />{notice}<button onClick={() => setNotice("")} aria-label="Dismiss notice"><X size={15} /></button></div>}

        <section className="content-grid" id="challenges">
          <aside className="challenge-sidebar">
            <div className="sidebar-heading">
              <div><span className="section-kicker">THE TASK BOARD</span><h2>Challenges <span className="count-pill">{challenges.length}</span></h2></div>
              <button className="icon-button" title="Filter challenges"><Filter size={16} /></button>
            </div>
            <label className="search-box"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a challenge..." /><kbd>⌘ K</kbd></label>
            <div className="filter-row">
              <select value={language} onChange={(event) => setLanguage(event.target.value)} aria-label="Filter by language">
                <option>All languages</option><option>Python</option><option>TypeScript</option>
              </select>
              <select value={difficulty} onChange={(event) => setDifficulty(event.target.value)} aria-label="Filter by difficulty">
                <option>All levels</option><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option><option value="expert">Expert</option>
              </select>
            </div>
            <div className="challenge-list">
              {challenges.map((challenge) => (
                <button key={challenge.id} className={`challenge-item ${selected?.id === challenge.id ? "selected" : ""}`} onClick={() => { setSelectedId(challenge.id); setActiveTab("overview"); setSelectedSubmission(null); setEvaluationReport(null); }}>
                  <div className="challenge-item-top"><span className="language-dot" data-language={challenge.language}>{challenge.language === "Python" ? "Py" : "TS"}</span><span className={`difficulty difficulty-${challenge.difficulty}`}>{challenge.difficulty}</span></div>
                  <strong>{challenge.title}</strong>
                  <p>{challenge.summary}</p>
                  <div className="challenge-item-bottom"><span>{challenge.category}</span><span><Clock3 size={12} /> {challenge.estimatedMinutes} min</span></div>
                </button>
              ))}
              {challenges.length === 0 && <div className="empty-state">No challenges match these filters.</div>}
            </div>
            <div className="sidebar-footer"><span className="pulse-dot" /> More challenges are being prepared</div>
          </aside>

          {selected ? (
            <section className="task-main" id="workspace">
              <div className="breadcrumb"><span>Challenges</span><span>/</span><strong>{selected.category}</strong><span>/</span><span className="breadcrumb-current">{selected.id}</span></div>
              <div className="task-heading">
                <div className="task-tags"><span className="tag tag-category">{selected.category}</span><span className={`difficulty difficulty-${selected.difficulty}`}>{selected.difficulty}</span><span className="tag">{selected.language}</span></div>
                <h2>{selected.title}</h2>
                <p>{selected.description}</p>
                <div className="task-meta"><span><Clock3 size={14} /> {selected.estimatedMinutes} min estimate</span><span><FileCode2 size={14} /> {selected.starterPath}</span><span><GitBranch size={14} /> Repository task</span></div>
              </div>
              <div className="tab-bar" role="tablist" aria-label="Challenge sections">
                <button role="tab" aria-selected={activeTab === "overview"} className={activeTab === "overview" ? "tab-active" : ""} onClick={() => setActiveTab("overview")}>Overview</button>
                <button role="tab" aria-selected={activeTab === "workspace"} className={activeTab === "workspace" ? "tab-active" : ""} onClick={() => setActiveTab("workspace")}>Workspace <span className="tab-count">{submissions.length}</span></button>
                <button role="tab" aria-selected={activeTab === "discussion"} className={activeTab === "discussion" ? "tab-active" : ""} onClick={() => setActiveTab("discussion")}>Discussion <span className="tab-count">{comments.length}</span></button>
              </div>

              {activeTab === "overview" && (
                <div className="overview-panel">
                  <div className="panel-section">
                    <div className="panel-title"><span className="panel-icon"><Code2 size={17} /></span><div><h3>What you&apos;ll work on</h3><p>Understand the problem before you touch the code.</p></div></div>
                    <p className="body-copy">{selected.description}</p>
                    <div className="tag-list">{selected.tags.map((tag) => <span className="tag" key={tag}>{tag}</span>)}</div>
                  </div>
                  <div className="panel-section">
                    <div className="panel-title"><span className="panel-icon"><Terminal size={17} /></span><div><h3>Get started</h3><p>Clone the codebase and reproduce the task locally.</p></div></div>
                    <div className="clone-command"><code>git clone {selected.cloneUrl}</code><button onClick={() => copyText(`git clone --branch milestone/isolated-execution --single-branch ${selected.cloneUrl}`)} aria-label="Copy clone command"><Copy size={15} /></button></div>
                    <div className="instruction-list">{selected.instructions.map((instruction, index) => <div className="instruction" key={instruction}><span>{String(index + 1).padStart(2, "0")}</span><p>{instruction}</p></div>)}</div>
                  </div>
                  <div className="panel-section deliverable">
                    <div className="panel-title"><span className="panel-icon green-panel"><CheckCircle2 size={17} /></span><div><h3>What to submit</h3><p>Show your engineering work, not just the final answer.</p></div></div>
                    <ul><li>A unified Git diff with focused changes</li><li>Tests added or updated for the behavior</li><li>A short explanation of trade-offs and edge cases</li></ul>
                  </div>
                  <div className="overview-actions"><button className="primary-button" onClick={() => setActiveTab("workspace")}>Open workspace <ArrowRight size={16} /></button><a className="text-link" href={selected.cloneUrl} target="_blank" rel="noreferrer">Open on GitHub <ArrowUpRight size={14} /></a></div>
                </div>
              )}

              {activeTab === "workspace" && (
                <div className="workspace-panel">
                  <div className="workspace-toolbar"><div><span className="live-dot" /> LOCAL PATCH WORKSPACE <span className="toolbar-muted">· paste a unified diff</span></div><button className="subtle-button" onClick={() => setPatch(initialCode)}><ArrowDownToLine size={14} /> Load example diff</button></div>
                  <div className="editor-label"><span><FileCode2 size={14} /> patch.diff</span><span>{new Blob([patch]).size.toLocaleString()} bytes · 64 KB limit</span></div>
                  <textarea className="code-editor" spellCheck={false} value={patch} onChange={(event) => setPatch(event.target.value)} aria-label="Unified diff editor" placeholder="Paste your git diff here..." />
                  <div className="editor-help"><CircleHelp size={14} /> Submit a unified diff. Intake checks validate its format and paths; they do not execute code or run your project&apos;s tests.</div>
                  <div className="submit-row"><div><strong>Ready to share your patch?</strong><small>You&apos;ll receive an intake report and a reviewable submission record.</small></div><button className="primary-button" onClick={() => setShowSubmit(true)}><Send size={15} /> Submit patch</button></div>
                  {submissions.length > 0 && <div className="submission-history"><h3>Recent submissions</h3>{submissions.map((submission) => <button key={submission.id} className="submission-row" onClick={() => fetch(`/api/submissions/${submission.id}`).then((response) => response.json()).then((data) => { setSelectedSubmission(data.submission); setEvaluationReport(data.evaluation ?? null); })}><span className="submission-icon"><GitBranch size={15} /></span><span><strong>{submission.title}</strong><small>{submission.author} · {new Date(submission.createdAt).toLocaleString()}</small></span><span className={`submission-status ${submission.status}`}>{submission.status === "ready_for_review" ? "Ready for review" : "Needs changes"}</span><ArrowRight size={15} /></button>)}</div>}
                  {selectedSubmission && <div className="report-card"><div className="report-heading"><div><span className="section-kicker">INTAKE REPORT</span><h3>{selectedSubmission.title}</h3></div><button className="icon-button" onClick={() => { setSelectedSubmission(null); setEvaluationReport(null); }} aria-label="Close report"><X size={16} /></button></div><div className="check-list">{selectedSubmission.checks.map((check) => <div className="check-row" key={check.id}><span className={check.status === "passed" ? "check-pass" : "check-fail"}>{check.status === "passed" ? <Check size={14} /> : <X size={14} />}</span><div><strong>{check.label}</strong><small>{check.detail}</small></div></div>)}</div><div className="execution-actions">{selectedSubmission.challengeId === "reject-boolean-schema-version" ? <button className="primary-button" onClick={runTests} disabled={runningEvaluation}><Terminal size={15} /> {runningEvaluation ? "Running isolated tests..." : "Run tests"}</button> : <span className="execution-note"><ShieldCheck size={16} /> An isolated execution profile has not been configured for this challenge yet.</span>}</div>{evaluationReport && <div className={`evaluation-result evaluation-${evaluationReport.status}`}><div className="evaluation-result-heading"><strong>Execution: {evaluationReport.status.replaceAll("_", " ")}</strong><small>{evaluationReport.createdAt ? new Date(evaluationReport.createdAt).toLocaleString() : ""}</small></div><pre>{evaluationReport.output || "No test output was produced."}</pre><small className="evaluation-limits">Network disabled · {evaluationReport.limits.timeoutSeconds}s timeout · {evaluationReport.limits.memoryMegabytes} MB memory · {evaluationReport.limits.pids} process limit</small></div>}<div className="execution-note"><ShieldCheck size={16} /> Patch intake and test execution are separate. Tests run on a dedicated runner service, not inside the web/API process.</div></div>}
                </div>
              )}

              {activeTab === "discussion" && (
                <div className="discussion-panel" id="discussion">
                  <div className="discussion-intro"><div><h3>Engineering discussion</h3><p>Share an approach, ask a question, or explain a trade-off.</p></div><span className="discussion-count">{comments.length} messages</span></div>
                  <div className="comment-list">
                    {comments.length === 0 && <div className="empty-discussion"><MessageSquare size={24} /><strong>Start the technical conversation</strong><p>No messages yet. Be the first to share an insight or ask a question.</p></div>}
                    {comments.map((comment) => <article className="comment" key={comment.id}><span className="comment-avatar">{initials(comment.author)}</span><div className="comment-content"><div className="comment-meta"><strong>{comment.author}</strong><time>{new Date(comment.createdAt).toLocaleString()}</time></div><p>{comment.body}</p></div></article>)}
                  </div>
                  <div className="comment-composer"><div className="composer-author"><span className="comment-avatar">{initials(author)}</span><input aria-label="Your display name" value={author} onChange={(event) => setAuthor(event.target.value)} maxLength={60} /></div><textarea value={commentDraft} onChange={(event) => setCommentDraft(event.target.value)} placeholder="Share a technical thought..." maxLength={4000} rows={4} /><div className="composer-footer"><small>Keep it constructive and focused on the code.</small><button className="primary-button" onClick={postComment} disabled={busy || commentDraft.trim().length < 2}><Send size={14} /> Post comment</button></div></div>
                </div>
              )}
            </section>
          ) : (
            <section className="task-main empty-main"><FileCode2 size={30} /><h2>No matching challenges</h2><p>Try changing your search or filters.</p><button className="subtle-button" onClick={() => { setQuery(""); setLanguage("All languages"); setDifficulty("All levels"); }}>Clear filters</button></section>
          )}

          <aside className="right-sidebar">
            <div className="side-card profile-card"><div className="side-card-heading"><span className="section-kicker">YOUR WORKSPACE</span><span className="profile-spark"><Sparkles size={15} /></span></div><div className="profile-row"><span className="profile-avatar">{initials(author)}</span><div><strong>{author}</strong><small>Engineer · Community</small></div></div><div className="profile-stats"><div><strong>{submissions.length}</strong><small>Submissions</small></div><div><strong>{comments.length}</strong><small>Comments</small></div><div><strong>{challenges.length}</strong><small>Tasks</small></div></div></div>
            <div className="side-card"><div className="side-card-heading"><h3>Submission checklist</h3><span className="checklist-count">4 items</span></div><div className="checklist"><div><CheckCircle2 size={15} /><span>Reproduce the issue</span></div><div><CheckCircle2 size={15} /><span>Understand the code path</span></div><div><CircleHelp size={15} /><span>Add regression coverage</span></div><div><CircleHelp size={15} /><span>Explain your trade-offs</span></div></div></div>
            <div className="side-card side-help"><span className="help-icon"><CircleHelp size={17} /></span><h3>Need a hand?</h3><p>Good engineering is collaborative. Ask questions in the challenge discussion.</p><button className="text-link" onClick={() => setActiveTab("discussion")}>Open discussion <ArrowRight size={14} /></button></div>
            <div className="safety-card"><ShieldCheck size={17} /><div><strong>Sandboxing is in progress</strong><p>Patch intake is available. Secure execution and real test runs will arrive only after isolation controls are ready.</p></div></div>
          </aside>
        </section>
        <footer className="footer"><span>© 2026 PatchForge</span><span>Built for engineers who care about the details.</span><a href="https://github.com/toe-dot-tech/Roxto" target="_blank" rel="noreferrer">Open source <ArrowUpRight size={12} /></a></footer>
      </div>

      {showSubmit && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowSubmit(false); }}>
          <section className="submit-modal" role="dialog" aria-modal="true" aria-labelledby="submit-title">
            <div className="modal-top"><span className="modal-icon"><GitBranch size={19} /></span><button className="icon-button" onClick={() => setShowSubmit(false)} aria-label="Close dialog"><X size={17} /></button></div>
            <h2 id="submit-title">Submit your patch</h2><p>Give your work a clear title. PatchForge will run intake checks and save a reviewable submission.</p>
            <label className="form-label">Submission title<input value={submissionTitle} onChange={(event) => setSubmissionTitle(event.target.value)} maxLength={120} /></label>
            <label className="form-label">Display name<input value={author} onChange={(event) => setAuthor(event.target.value)} maxLength={60} /></label>
            <div className="modal-info"><ShieldCheck size={16} /><span>For safety, this milestone does not execute submitted code or claim that tests passed.</span></div>
            <div className="modal-actions"><button className="subtle-button" onClick={() => setShowSubmit(false)}>Cancel</button><button className="primary-button" onClick={submitPatch} disabled={busy || submissionTitle.trim().length < 4 || !patch.trim()}>{busy ? "Submitting..." : "Run intake checks"} <ArrowRight size={15} /></button></div>
          </section>
        </div>
      )}
    </main>
  );
}
