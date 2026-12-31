/** Rewrite rules that strip noise from well-known URLs. The first match wins. */
const CLEANUP_RULES: ReadonlyArray<readonly [RegExp, string]> = [
  // Amazon: /dp/[ASIN]
  [/(https?:\/\/[0-9a-z.-]*amazon[0-9a-z.-]*)\/.*\/?dp\/([a-zA-Z0-9]+)\/?.*/, '$1/dp/$2'],
  // Amazon: /gp/product/[ASIN]/
  [/(https?:\/\/[0-9a-z.-]*amazon[0-9a-z.-]*)\/.*\/?gp\/product\/([a-zA-Z0-9]+)\/?.*/, '$1/dp/$2'],
  // Amazon: /exec/obidos/ASIN/
  [/(https?:\/\/[0-9a-z.-]*amazon[0-9a-z.-]*)\/.*\/?exec\/obidos\/ASIN\/([a-zA-Z0-9]+)\/?.*/, '$1/dp/$2'],
  // Redmine: /issues/123?issue_count=3&issue_position=2&...
  [/(https?:\/\/[0-9a-z.-].+)\/issues\/([0-9]+)\?(&?((issue_count|issue_position|next_issue_id|prev_issue_id)=[0-9]+))+/, '$1/issues/$2'],
];

export function cleanUrl(url: string): string {
  const rule = CLEANUP_RULES.find(([pattern]) => pattern.test(url));
  return rule ? url.replace(rule[0], rule[1]) : url;
}
