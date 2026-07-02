const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export type RouteFormInput = {
  title: string;
  date: string;
  url: string | null;
  gpxFile: File;
};

export function parseRouteFormData(formData: FormData): RouteFormInput {
  const title = stringField(formData.get("title"), "タイトル");
  const date = stringField(formData.get("date"), "日付");
  const gpxEntry = formData.get("gpx");

  if (!(gpxEntry instanceof File)) {
    throw new Error("GPX ファイルを指定してください");
  }

  const urlRaw = formData.get("url");
  const url =
    typeof urlRaw === "string" && urlRaw.trim().length > 0 ? validateUrl(urlRaw.trim()) : null;

  validateTitle(title);
  validateDate(date);

  return {
    title: title.trim(),
    date,
    url,
    gpxFile: gpxEntry,
  };
}

function stringField(value: FormDataEntryValue | null, label: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`${label}を入力してください`);
  }
  return value;
}

function validateTitle(title: string): void {
  if (title.trim().length > 200) {
    throw new Error("タイトルは 200 文字以内にしてください");
  }
}

function validateDate(date: string): void {
  if (!DATE_PATTERN.test(date)) {
    throw new Error("日付は YYYY-MM-DD 形式で入力してください");
  }

  const [yearText, monthText, dayText] = date.split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    throw new Error("有効な日付を入力してください");
  }
}

function validateUrl(url: string): string {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error("URL の形式が正しくありません");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("URL は http:// または https:// から始めてください");
  }

  return parsed.toString();
}
