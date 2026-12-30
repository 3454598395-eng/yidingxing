// macOS WebKit component test. This process renders only the local app in memory.
// Usage: build as documented in README.md. No phone is required.
#import <AppKit/AppKit.h>
#import <WebKit/WebKit.h>
static NSString *readFile(NSString *path){
    NSError *error=nil;
    NSString *s=[NSString stringWithContentsOfFile:path encoding:NSUTF8StringEncoding error:&error];
    if(!s){NSLog(@"%@",error);exit(2);}
    return s;
}
static void pump(double seconds){
    [[NSRunLoop currentRunLoop] runUntilDate:[NSDate dateWithTimeIntervalSinceNow:seconds]];
}
static NSString *js(WebView *view, NSString *src){
    return [view stringByEvaluatingJavaScriptFromString:[NSString stringWithFormat:@"(function(){try{return String((%@))}catch(e){return 'FAIL '+e.message+' '+e.stack}})()",src]];
}
static void run(WebView *view,NSString *src){
    NSString *out=js(view,src);
    if(!out||[out hasPrefix:@"FAIL"]){NSLog(@"Error: %@\n%@",src,out);exit(1);}
    if(![out isEqualToString:@"undefined"])printf("%s\n",out.UTF8String);
}
int main(int argc,const char *argv[]){
    @autoreleasepool{
        if(argc<5)return 2;
        [NSApplication sharedApplication];
        NSRect frame=NSMakeRect(0,0,atoi(argv[1]),atoi(argv[2]));
        WebView *wv=[[WebView alloc] initWithFrame:frame frameName:nil groupName:nil];
        NSString *dest=[NSString stringWithUTF8String:argv[3]];
        [[NSFileManager defaultManager]createDirectoryAtPath:dest withIntermediateDirectories:YES attributes:nil error:nil];
        NSString *src=argc>5?[NSString stringWithUTF8String:argv[5]]:@"index.html";
        [wv.mainFrame loadHTMLString:readFile(src) baseURL:[NSURL fileURLWithPath:[src stringByStandardizingPath]]];
        for(int i=0;i<25;i++){pump(.08);if([js(wv,@"!!document.querySelector('.start-screen')") isEqualToString:@"true"])break;}
        run(wv,@"[innerWidth,innerHeight,typeof C,typeof Documents,typeof db,document.body.innerText.slice(0,50)]");
        run(wv,[NSString stringWithFormat:@"window.fixture=%@, fixture.questions.length",readFile(@"tests/长病例练习.json")]);
        NSArray *steps=[readFile([NSString stringWithUTF8String:argv[4]]) componentsSeparatedByString:@"\n"];
        for(NSString *line in steps){
            if(![line length]||[line hasPrefix:@"//"])continue;
            if([line hasPrefix:@"@"]){
                if(getenv("NOSNAP"))continue;
                pump(.32);
                run(wv,@"Array.from(document.getAnimations()).forEach(a=>a.finish())");pump(.05);
                NSString *name=[[line substringFromIndex:1]stringByAppendingPathExtension:@"png"];
                NSView *view=wv.mainFrame.frameView.documentView;
                NSRect capture=NSMakeRect(0,0,frame.size.width,frame.size.height);
                NSBitmapImageRep *bitmap=[view bitmapImageRepForCachingDisplayInRect:capture];
                [view cacheDisplayInRect:capture toBitmapImageRep:bitmap];
                if(![[bitmap representationUsingType:NSBitmapImageFileTypePNG properties:@{}] writeToFile:[dest stringByAppendingPathComponent:name] atomically:YES])return 3;
            }else if([line hasPrefix:@"~"]){pump([line substringFromIndex:1].doubleValue);}
            else{run(wv,line);pump(.025);}
        }
    }
    return 0;
}
