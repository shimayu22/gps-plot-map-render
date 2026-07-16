import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import type { RouteSummary } from "@shared/types";
import { formatRouteDistanceLabel } from "@shared/distance";
import {
  deleteRoute,
  fetchRouteSummaries,
  getAdminToken,
  setAdminToken,
  toErrorMessage,
  updateRoute,
  uploadRoute,
} from "../lib/api";

export default function AdminPage() {
  const loadGeneration = useRef(0);
  const [token, setToken] = useState(getAdminToken() ?? "");
  const [routes, setRoutes] = useState<RouteSummary[]>([]);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [url, setUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [lastUploadedTitle, setLastUploadedTitle] = useState<string | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [loadingRoutes, setLoadingRoutes] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editUrl, setEditUrl] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadRoutes = useCallback(async () => {
    const generation = ++loadGeneration.current;
    setLoadingRoutes(true);
    try {
      const routeSummaries = await fetchRouteSummaries();
      if (generation !== loadGeneration.current) {
        return;
      }
      setRoutes(routeSummaries);
    } catch (loadError) {
      if (generation !== loadGeneration.current) {
        return;
      }
      setMessage(toErrorMessage(loadError, "一覧の取得に失敗しました"));
    } finally {
      if (generation === loadGeneration.current) {
        setLoadingRoutes(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadRoutes();
  }, [loadRoutes]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setLastUploadedTitle(null);

    if (!file) {
      setMessage("GPX ファイルを選択してください");
      return;
    }

    setAdminToken(token.trim());
    const formData = new FormData();
    formData.append("gpx", file);
    formData.append("title", title);
    formData.append("date", date);
    if (url.trim()) {
      formData.append("url", url.trim());
    }

    setSubmitting(true);
    try {
      const route = await uploadRoute(formData);
      setMessage(`「${route.title}」を登録しました`);
      setLastUploadedTitle(route.title);
      setTitle("");
      setDate("");
      setUrl("");
      setFile(null);
      setFormKey((current) => current + 1);
      await loadRoutes();
    } catch (submitError) {
      setMessage(toErrorMessage(submitError, "アップロードに失敗しました"));
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(route: RouteSummary) {
    setEditingId(route.id);
    setEditTitle(route.title);
    setEditDate(route.date);
    setEditUrl(route.url ?? "");
    setMessage(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditTitle("");
    setEditDate("");
    setEditUrl("");
  }

  async function handleUpdate(route: RouteSummary) {
    setAdminToken(token.trim());
    setUpdatingId(route.id);
    setMessage(null);

    try {
      await updateRoute(route.id, {
        title: editTitle,
        date: editDate,
        url: editUrl.trim() ? editUrl.trim() : null,
      });
      setMessage(`「${editTitle}」を更新しました`);
      cancelEdit();
      await loadRoutes();
    } catch (updateError) {
      setMessage(toErrorMessage(updateError, "更新に失敗しました"));
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleDelete(route: RouteSummary) {
    if (!window.confirm(`「${route.title}」を削除しますか？`)) {
      return;
    }

    setAdminToken(token.trim());
    setDeletingId(route.id);
    setMessage(null);

    try {
      await deleteRoute(route.id);
      setMessage(`「${route.title}」を削除しました`);
      await loadRoutes();
    } catch (deleteError) {
      setMessage(toErrorMessage(deleteError, "削除に失敗しました"));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="admin-page admin-page-wide">
      <h2>GPX 登録</h2>
      <p className="muted-text">
        管理トークンは Cloudflare の環境変数 <code>ADMIN_TOKEN</code> と同じ値を入力してください。
      </p>
      <form key={formKey} className="admin-form" onSubmit={handleSubmit}>
        <label>
          管理トークン
          <input
            type="password"
            value={token}
            onChange={(event) => setToken(event.target.value)}
            autoComplete="off"
            required
          />
        </label>
        <label>
          GPX ファイル
          <input
            type="file"
            accept=".gpx,application/gpx+xml"
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            required
          />
        </label>
        <label>
          タイトル
          <input value={title} onChange={(event) => setTitle(event.target.value)} required />
        </label>
        <label>
          日付
          <input type="date" value={date} onChange={(event) => setDate(event.target.value)} required />
        </label>
        <label>
          URL（任意）
          <input type="url" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://" />
        </label>
        <button type="submit" disabled={submitting}>
          {submitting ? "アップロード中…" : "アップロード"}
        </button>
      </form>
      {message && <p className="status-text">{message}</p>}
      {lastUploadedTitle && (
        <p className="status-text">
          <Link to="/">地図で確認する</Link>
        </p>
      )}

      <section className="admin-route-list">
        <h3>登録済みルート</h3>
        {loadingRoutes && <p className="muted-text">読み込み中…</p>}
        {!loadingRoutes && routes.length === 0 && (
          <p className="muted-text">登録済みルートはありません。</p>
        )}
        <ul className="admin-routes">
          {routes.map((route) => {
            const distanceLabel = formatRouteDistanceLabel(route.distanceMeters);

            return (
            <li key={route.id} className="admin-route-row">
              {editingId === route.id ? (
                <form
                  className="admin-edit-form"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void handleUpdate(route);
                  }}
                >
                  <label>
                    タイトル
                    <input
                      value={editTitle}
                      onChange={(event) => setEditTitle(event.target.value)}
                      required
                    />
                  </label>
                  <label>
                    日付
                    <input
                      type="date"
                      value={editDate}
                      onChange={(event) => setEditDate(event.target.value)}
                      required
                    />
                  </label>
                  <label>
                    URL（任意）
                    <input
                      type="url"
                      value={editUrl}
                      onChange={(event) => setEditUrl(event.target.value)}
                      placeholder="https://"
                    />
                  </label>
                  <div className="admin-route-actions">
                    <button type="submit" disabled={updatingId === route.id}>
                      {updatingId === route.id ? "保存中…" : "保存"}
                    </button>
                    <button type="button" onClick={cancelEdit} disabled={updatingId === route.id}>
                      キャンセル
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div>
                    <span className="route-date">{route.date}</span>
                    <span className="route-title">{route.title}</span>
                    {distanceLabel && <span className="route-distance">{distanceLabel}</span>}
                    {route.url && (
                      <a href={route.url} target="_blank" rel="noreferrer" className="admin-route-url">
                        {route.url}
                      </a>
                    )}
                  </div>
                  <div className="admin-route-actions">
                    <Link to={`/?route=${route.id}`}>地図</Link>
                    <button type="button" onClick={() => startEdit(route)}>
                      編集
                    </button>
                    <button
                      type="button"
                      className="danger-button"
                      disabled={deletingId === route.id}
                      onClick={() => void handleDelete(route)}
                    >
                      {deletingId === route.id ? "削除中…" : "削除"}
                    </button>
                  </div>
                </>
              )}
            </li>
            );
          })}
        </ul>
      </section>
    </section>
  );
}
