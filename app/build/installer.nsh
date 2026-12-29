; Adds "Verify with HashNow" to the right-click menu of files in Windows Explorer
!macro customInstall
  WriteRegStr SHCTX "Software\Classes\*\shell\HashNow" "" "Verify with HashNow"
  WriteRegStr SHCTX "Software\Classes\*\shell\HashNow" "Icon" "$appExe"
  ; Lets the entry show for more than 15 selected files
  WriteRegStr SHCTX "Software\Classes\*\shell\HashNow" "MultiSelectModel" "Player"
  WriteRegStr SHCTX "Software\Classes\*\shell\HashNow\command" "" '"$appExe" "%1"'
!macroend

!macro customUnInstall
  DeleteRegKey SHCTX "Software\Classes\*\shell\HashNow"
!macroend
