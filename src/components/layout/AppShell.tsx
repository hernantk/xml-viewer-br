import { useEffect, useState } from "react";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { DocumentViewer } from "../viewers/DocumentViewer";
import { EmptyState } from "../common/EmptyState";
import { FileDropZone } from "../common/FileDropZone";
import { UpdaterModal } from "../common/UpdaterModal";
import { useAssociatedFileOpen } from "@/hooks/useAssociatedFileOpen";
import { useUpdater } from "@/hooks/useUpdater";
import { migrateRecentFilesToLibrary, useDocumentStore } from "@/store/documentStore";
import { getMsUntilIbsCbsAutoActivation } from "@/utils/ibsCbsActivation";

export function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const currentDocument = useDocumentStore((s) => s.currentDocument);
  const loading = useDocumentStore((s) => s.loading);
  const error = useDocumentStore((s) => s.error);
  const initializeDownloadDir = useDocumentStore((s) => s.initializeDownloadDir);
  const syncIbsCbsAutoActivation = useDocumentStore((s) => s.syncIbsCbsAutoActivation);

  const { nfeDownloadNotice } = useAssociatedFileOpen();
  const updater = useUpdater();

  useEffect(() => {
    void initializeDownloadDir();
  }, [initializeDownloadDir]);

  useEffect(() => {
    void migrateRecentFilesToLibrary();
  }, []);

  useEffect(() => {
    syncIbsCbsAutoActivation();

    const handleResume = () => syncIbsCbsAutoActivation();
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        syncIbsCbsAutoActivation();
      }
    };
    window.addEventListener("focus", handleResume);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    const msUntilActivation = getMsUntilIbsCbsAutoActivation();
    const MAX_TIMEOUT_MS = 2_147_483_647;
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (msUntilActivation !== null && msUntilActivation <= MAX_TIMEOUT_MS) {
      timer = setTimeout(() => syncIbsCbsAutoActivation(), msUntilActivation + 50);
    }

    return () => {
      window.removeEventListener("focus", handleResume);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (timer !== undefined) {
        clearTimeout(timer);
      }
    };
  }, [syncIbsCbsAutoActivation]);

  return (
    <FileDropZone>
      <div className="flex h-screen overflow-hidden" inert={updater.showSplash || updater.blocking}>
        {sidebarOpen && <Sidebar />}
        <div className="flex flex-col flex-1 min-w-0">
          <Header
            sidebarOpen={sidebarOpen}
            onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
            hasUpdate={updater.status === "available" || updater.status === "ready"}
            updateStatus={updater.status}
            updateVersion={updater.updateInfo?.version}
            onShowUpdate={updater.openModal}
          />
          <main className="flex-1 overflow-auto bg-gray-50 dark:bg-gray-800">
            {currentDocument || loading || error ? (
              <DocumentViewer />
            ) : (
              <EmptyState />
            )}
          </main>
        </div>
      </div>
      <UpdaterModal
        showSplash={updater.showSplash}
        blocking={updater.blocking}
        status={updater.status}
        updateInfo={updater.updateInfo}
        downloadProgress={updater.downloadProgress}
        downloadedBytes={updater.downloadedBytes}
        totalBytes={updater.totalBytes}
        errorMessage={updater.errorMessage}
        onDownload={updater.downloadAndInstall}
        onRelaunch={updater.relaunch}
        onContinueWithoutUpdate={updater.continueWithoutUpdate}
      />
      {nfeDownloadNotice && (
        <div className="fixed bottom-4 right-4 z-50 bg-green-600 text-white text-sm px-4 py-2 rounded-lg shadow-lg no-print">
          {nfeDownloadNotice}
        </div>
      )}
    </FileDropZone>
  );
}
