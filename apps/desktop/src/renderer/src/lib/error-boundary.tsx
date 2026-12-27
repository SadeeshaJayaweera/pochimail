import { useT } from "@pochimail/ui/i18n/i18n-provider.tsx";
import { Component, type ErrorInfo, type ReactNode } from "react";
import { causeName } from "#shared/cause-name.ts";
import { ErrorScreen } from "./error-screen.tsx";

type Props = { children: ReactNode };
type State = { error: Error | null };

const describeCause = (error: Error): string => {
  const cause = causeName(error);
  if (cause === "StorageError") return `Local data could not be read (${cause})`;
  if (cause === "ChunkLoadError") return `Part of the app failed to load (${cause})`;
  if (cause === "NetworkError" || cause === "Offline")
    return `A network connection could not be completed (${cause})`;
  return `A screen could not be displayed (${cause})`;
};

function ErrorState({ error }: { error: Error }) {
  const t = useT();
  return (
    <ErrorScreen
      title={t("shell.error.title")}
      description={t("shell.error.body")}
      details={describeCause(error)}
      onRetry={() => window.location.reload()}
    />
  );
}

export class AppErrorBoundary extends Component<Props, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(
      JSON.stringify({
        event: "renderer-error",
        cause: causeName(error),
        componentStack: info.componentStack,
      }),
    );
  }

  override render(): ReactNode {
    if (this.state.error !== null) {
      return <ErrorState error={this.state.error} />;
    }
    return this.props.children;
  }
}
