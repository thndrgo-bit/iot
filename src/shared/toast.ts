import { createStore, useStore } from "./store";

const toastStore = createStore({ msg: "", show: false });
let timer: ReturnType<typeof setTimeout> | undefined;

/** Same behaviour as the original toast(): shown 3.2 s. */
export function toast(msg: string) {
  toastStore.state.msg = msg;
  toastStore.state.show = true;
  toastStore.emit();
  clearTimeout(timer);
  timer = setTimeout(() => { toastStore.state.show = false; toastStore.emit(); }, 3200);
}

export const useToast = () => useStore(toastStore);
