import {describe,it,expect} from "vitest";
import {destination,duration,messageText,queryValue,searchText} from "../../src/server/security/validation.js";
import {findCatalog} from "../../src/server/modules/catalog.js";
describe("G4 validation and catalog",()=>{
  it("T-001-01 finds deterministic records with case insensitive literal substring",()=>expect(findCatalog("BOOK").map(r=>r.id)).toEqual(["P01","P04"]));
  it("T-001-04 handles missing search and preserves accepted input",()=>{expect(searchText(undefined)).toBe("");expect(searchText(" A&B ")).toBe(" A&B ");expect(()=>searchText("x".repeat(121))).toThrow();expect(()=>searchText("A\rB")).toThrow();expect(()=>searchText("A\ud800B")).toThrow();});
  it("T-001-03 decodes exactly once and rejects repeated keys",()=>{expect(queryValue("/lab/search?q=%2526","q")).toBe("%26");expect(()=>queryValue("/lab/search?q=a&q=b","q")).toThrow();expect(()=>queryValue("/lab/search?q=%E0","q")).toThrow();});
  it("T-002-04 validates exact message shape and limits",()=>{expect(messageText({text:" A&B "})).toBe(" A&B ");for(const x of [{text:" "},{text:"a",extra:true},{text:"x".repeat(1001)},{text:"A\ud800B"}])expect(()=>messageText(x)).toThrow();});
  it("T-004-01 validates supported duration bounds",()=>{expect(duration("1")).toBe(1);expect(duration("60")).toBe(60);expect(duration("3")).toBe(3);});
  it("T-004-02/03 defaults only when omitted, rejects malformed or out of range",()=>{expect(duration(undefined)).toBe(3);for(const x of ["0","61","3.5"," 3","03","","3x"])expect(()=>duration(x)).toThrow();});
  it("T-005-03 uses exact route membership",()=>{expect(destination("review").path).toBe("/lab/navigation/review");expect(destination(undefined).path).toBe("/lab/navigation/overview");for(const x of ["Review","constructor","unknown"," review"])expect(()=>destination(x)).toThrow();});
});
