export type ConnectionTestStatus = "idle" | "testing" | "success" | "failed";
export type ConnectionTestResult = Exclude<ConnectionTestStatus, "testing">;

export interface ConnectionTester {
    run(check: () => Promise<ConnectionTestResult>): Promise<void>;
    dispose(): void;
}

/** Keep connection-test status in step with the latest test and its reset timer. */
export function createConnectionTester(
    setStatus: (status: ConnectionTestStatus) => void,
    resetDelay = 2000,
): ConnectionTester {
    let latest = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const clearTimer = () => {
        if (timer !== null) {
            clearTimeout(timer);
            timer = null;
        }
    };

    return {
        async run(check) {
            const request = ++latest;
            clearTimer();
            setStatus("testing");
            let result: ConnectionTestResult;
            try {
                result = await check();
            } catch {
                result = "failed";
            }
            if (request !== latest) return;
            setStatus(result);
            timer = setTimeout(() => {
                if (request === latest) {
                    setStatus("idle");
                    timer = null;
                }
            }, resetDelay);
        },
        dispose() {
            latest++;
            clearTimer();
        },
    };
}
