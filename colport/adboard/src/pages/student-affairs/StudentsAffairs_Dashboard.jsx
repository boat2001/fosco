import { Helmet } from "react-helmet";
import {  } from "react-icons/pi";
// import "../../styles/pages-styles/Dashboard.css"

export default function StudentsAffairs_Dashboard(){
    return(
        <main className="adboard-dashboard">
            <Helmet><title>Dashboard | Adboard</title></Helmet>
            
            <div className="container it-dashboard">
                <div className="card">
                    <h1>This is the Dashboard</h1>
                </div>
            </div>
        </main>
    )
}
