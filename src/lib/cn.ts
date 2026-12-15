// Class merging fitted to the classes this project writes: `cn build` compiles the tables from
// the sources at every build, so the first load carries only what is used (C1, liviana).
import { createCn } from "cn/engine"
import tables from "../../generated/cn-tables"

export const cn = createCn(tables)
