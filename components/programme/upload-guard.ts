// Vercel refuses a form post over about 4.5MB before our code runs, and the student just sees nothing happen.
// So the forms check the total size of the chosen files in the browser and say it plainly.
export const MAX_UPLOAD = 4 * 1024 * 1024;
export function tooBig(form: HTMLFormElement) {
  let total = 0;
  form.querySelectorAll<HTMLInputElement>('input[type="file"]').forEach((i) => { for (const f of i.files ?? []) total += f.size; });
  return total > MAX_UPLOAD;
}
export function clearFiles(form: HTMLFormElement) {
  form.querySelectorAll<HTMLInputElement>('input[type="file"]').forEach((i) => { i.value = ""; });
}
export const TOO_BIG = "选的文件加起来超过 4MB，送不出去。请换小一点的文件（或先不上传文件，只打字），再按一次。";
