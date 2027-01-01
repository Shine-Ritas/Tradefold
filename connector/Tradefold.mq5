#property service
#property version "1.01"
#property description "Tradefold: read balance and deal history only when a local journal requests it."
#define REQUEST "Tradefold\\request.txt"
#define TEMPFILE "Tradefold\\pending.tsv"
#define RESPONSE "Tradefold\\response.tsv"

string Clean(string value)
{
   StringReplace(value,"\t"," ");
   StringReplace(value,"\n"," ");
   StringReplace(value,"\r"," ");
   return value;
}

void ExportHistory(const string nonce)
{
   long login=AccountInfoInteger(ACCOUNT_LOGIN);
   string server=AccountInfoString(ACCOUNT_SERVER);
   string currency=AccountInfoString(ACCOUNT_CURRENCY);
   if(!TerminalInfoInteger(TERMINAL_CONNECTED) || login<=0 || server=="" || currency=="") return;
   if(!HistorySelect(0,D'3000.12.31')) return;
   int total=HistoryDealsTotal(), rows=0;
   int file=FileOpen(TEMPFILE,FILE_WRITE|FILE_CSV|FILE_ANSI,'\t',CP_UTF8);
   if(file==INVALID_HANDLE) return;
   int digits=(int)AccountInfoInteger(ACCOUNT_CURRENCY_DIGITS);
   ResetLastError();
   double balance=AccountInfoDouble(ACCOUNT_BALANCE);
   if(GetLastError()!=0 || !MathIsValidNumber(balance)) {FileClose(file);return;}
   FileWrite(file,nonce,Clean(server),login,Clean(currency),digits,DoubleToString(balance,digits));
   for(int i=0;i<total && !IsStopped();i++)
   {
      ulong ticket=HistoryDealGetTicket(i);
      if(ticket==0) {FileClose(file);return;}
      long kind=HistoryDealGetInteger(ticket,DEAL_TYPE);
      if(kind!=DEAL_TYPE_BUY && kind!=DEAL_TYPE_SELL) continue;
      if(!FileWrite(file,ticket,HistoryDealGetInteger(ticket,DEAL_POSITION_ID),
         HistoryDealGetInteger(ticket,DEAL_TIME_MSC),kind,HistoryDealGetInteger(ticket,DEAL_ENTRY),
         Clean(HistoryDealGetString(ticket,DEAL_SYMBOL)),
         HistoryDealGetDouble(ticket,DEAL_VOLUME),HistoryDealGetDouble(ticket,DEAL_PROFIT),
         HistoryDealGetDouble(ticket,DEAL_COMMISSION),HistoryDealGetDouble(ticket,DEAL_SWAP),
         HistoryDealGetDouble(ticket,DEAL_FEE),HistoryDealGetDouble(ticket,DEAL_PRICE)))
         {FileClose(file);return;}
      rows++;
   }
   FileWrite(file,"END",rows);
   FileClose(file);
   if(IsStopped() || !TerminalInfoInteger(TERMINAL_CONNECTED) ||
      login!=AccountInfoInteger(ACCOUNT_LOGIN) || server!=AccountInfoString(ACCOUNT_SERVER)) return;
   if(FileIsExist(REQUEST)) FileMove(TEMPFILE,0,RESPONSE,FILE_REWRITE);
}

void OnStart()
{
   string last="";
   while(!IsStopped())
   {
      if(FileIsExist(REQUEST))
      {
         int file=FileOpen(REQUEST,FILE_READ|FILE_TXT|FILE_ANSI|FILE_SHARE_READ,0,CP_UTF8);
         if(file!=INVALID_HANDLE)
         {
            string nonce=FileReadString(file);
            long expiry=StringToInteger(FileReadString(file));
            FileClose(file);
            if(StringLen(nonce)==36 && nonce!=last && expiry>=(long)TimeGMT())
            {
               last=nonce;
               ExportHistory(nonce);
            }
         }
      }
      Sleep(750);
   }
}
