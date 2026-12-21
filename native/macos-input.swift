// DeskMuse listen-only event bridge. Explicit opt-in; no input history, no text,
// no clipboard, no active-app inspection. Only transient animation signals.
import Foundation
import CoreGraphics
import Carbon

let arguments = Set(CommandLine.arguments.dropFirst())
let showLabels = arguments.contains("--show-key-hints")
let mayRequest = arguments.contains("--request-permission")
var lastKey: TimeInterval = 0, lastMove: TimeInterval = 0, lastClick: TimeInterval = 0
var eventTap: CFMachPort?
let physicalLabels: [Int64: String] = [
  0:"A",1:"S",2:"D",3:"F",4:"H",5:"G",6:"Z",7:"X",8:"C",9:"V",11:"B",12:"Q",13:"W",14:"E",15:"R",16:"Y",17:"T",
  18:"1",19:"2",20:"3",21:"4",22:"6",23:"5",24:"=",25:"9",26:"7",27:"-",28:"8",29:"0",30:"]",31:"O",32:"U",33:"[",34:"I",35:"P",
  36:"Enter",37:"L",38:"J",39:"'",40:"K",41:";",42:"Backslash",43:",",44:"/",45:"N",46:"M",47:".",48:"Tab",49:"Space",50:"`",51:"Backspace",53:"Esc",
  55:"Cmd",56:"Shift",57:"Caps",58:"Option",59:"Ctrl",60:"Shift",61:"Option",62:"Ctrl",63:"Fn",
  96:"F5",97:"F6",98:"F7",99:"F3",100:"F8",101:"F9",103:"F11",109:"F10",111:"F12",118:"F4",120:"F2",122:"F1",123:"←",124:"→",125:"↓",126:"↑"
]
func emit(_ dict: [String: String]) {
  guard let json = try? JSONSerialization.data(withJSONObject: dict) else { return }
  FileHandle.standardOutput.write(json + Data([10]))
}
func pulse(_ kind: String, _ event: CGEvent) {
  let now = ProcessInfo.processInfo.systemUptime
  if kind == "key" {
    guard now - lastKey >= 0.035 else { return }; lastKey = now
    var m = ["type":"pulse", "kind":"key"]
    // Physical key labels only when enabled. Do not infer typed characters or
    // bypass Secure Event Input. Never retain labels beyond this callback.
    if showLabels && !IsSecureEventInputEnabled() {
      if let label = physicalLabels[event.getIntegerValueField(.keyboardEventKeycode)] { m["label"] = label }
    }
    emit(m)
  } else if kind == "move" {
    guard now - lastMove >= 0.045 else { return }; lastMove = now
    emit(["type":"pulse","kind":"move"])
  } else {
    guard now - lastClick >= 0.035 else { return }; lastClick = now
    emit(["type":"pulse","kind":"click"])
  }
}
let callback: CGEventTapCallBack = { _, type, event, _ in
  switch type {
  case .tapDisabledByTimeout:
    if let tap = eventTap { CGEvent.tapEnable(tap: tap, enable: true) }
  case .tapDisabledByUserInput:
    emit(["type":"error","state":"permission-required"])
    CFRunLoopStop(CFRunLoopGetMain())
  case .keyDown, .flagsChanged: pulse("key",event)
  case .mouseMoved, .leftMouseDragged, .rightMouseDragged, .otherMouseDragged, .scrollWheel: pulse("move",event)
  case .leftMouseDown, .rightMouseDown, .otherMouseDown: pulse("click",event)
  default: break
  }
  return Unmanaged.passUnretained(event)
}
if #available(macOS 10.15, *) {
  if !CGPreflightListenEventAccess() {
    if mayRequest { _ = CGRequestListenEventAccess() }
    if !CGPreflightListenEventAccess() {
      emit(["type":"error","state":"permission-required"])
      exit(2)
    }
  }
}
let events: [CGEventType] = [.keyDown,.flagsChanged,.mouseMoved,.leftMouseDragged,.rightMouseDragged,.otherMouseDragged,.leftMouseDown,.rightMouseDown,.otherMouseDown,.scrollWheel]
let mask = events.reduce(CGEventMask(0)) { $0 | (CGEventMask(1) << $1.rawValue) }
guard let tap = CGEvent.tapCreate(tap: .cgSessionEventTap, place: .headInsertEventTap, options: .listenOnly, eventsOfInterest: mask, callback: callback, userInfo: nil) else {
  emit(["type":"error","state":"permission-required"]); exit(2)
}
eventTap = tap
let runLoopSource = CFMachPortCreateRunLoopSource(kCFAllocatorDefault, tap, 0)
CFRunLoopAddSource(CFRunLoopGetMain(), runLoopSource, .commonModes)
CGEvent.tapEnable(tap:tap, enable:true)
emit(["type":"ready"])
CFRunLoopRun()
