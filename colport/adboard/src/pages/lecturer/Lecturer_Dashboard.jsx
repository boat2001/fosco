import { Helmet } from "react-helmet";
import {  } from "react-icons/pi";
// import "../../styles/pages-styles/Lecturer_Dashboard.css"

export default function Lecturer_Dashboard(){
    return(
        <main className="adboard-dashboard">
            <Helmet><title>Dashboard | Adboard</title></Helmet>
            
            <div className="container lecturer-dashboard">
                <div className="card">
                    <h1>This is the Lecturer Dashboard</h1>
                </div>
            </div>
        </main>
    )
}
