export type ActionResult<T> =
    | { success: true; value: T }
    | { success: false; error: string };

export const ActionResult = {
    success<T>(result: T): ActionResult<T> {
        return {
            success: true,
            value: result,
        };
    },

    error<T = never>(message: string): ActionResult<T> {
        return {
            success: false,
            error: message,
        };
    },
};