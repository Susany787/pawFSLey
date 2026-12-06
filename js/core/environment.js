import { productionBuild as packagedProductionBuild } from "./production-marker.js";

export function selectEnvironment({ productionBuild, search = "" } = {}) {
  const production = productionBuild === true;
  const cloudTest = !production && new URLSearchParams(search).get("cloud-test") === "1";
  const cloudEnabled = production || cloudTest;
  return Object.freeze({
    name: production ? "production" : cloudTest ? "cloud-test" : "local",
    production,
    cloudEnabled,
    useLocalAccountStorage: !cloudEnabled,
    preserveCloudTestQuery: cloudTest,
    allowInternalDemo: !production,
  });
}

export const environment = selectEnvironment({
  productionBuild: packagedProductionBuild,
  search: globalThis.location?.search ?? "",
});
